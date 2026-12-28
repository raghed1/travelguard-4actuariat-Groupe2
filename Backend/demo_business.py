"""Run against local Compose only. Creates persistent, labeled demo records."""
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import time
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from uuid import uuid4

from smoke_roles import login


def call(role, path, body=None, method=None, expected=(200, 201, 204)):
    request = Request("http://127.0.0.1:4200/api/" + path,
                      None if body is None else json.dumps(body).encode(),
                      {"Content-Type": "application/json", "Authorization": "Bearer " + tokens[role]},
                      method=method)
    try:
        with urlopen(request, timeout=20) as response:
            code, data = response.status, response.read()
    except HTTPError as error:
        code, data = error.code, error.read()
    print(request.get_method(), path, code, flush=True)
    if code not in expected:
        raise AssertionError((code, data[:300]))
    return json.loads(data) if data and code < 400 else None


def wait_for(fetch, condition):
    for _ in range(15):
        value = fetch()
        if condition(value):
            return value
        time.sleep(1)
    raise AssertionError("Event not observed within 15 attempts")


tokens = {}
client, manager = "CLIENT", "GESTIONNAIRE"
travel, contract = "voyage/api/travels", "assurance/api/contracts"
claims, payouts = "reclamation/claims", "indemnisation/compensations"


def run():
    realm = Path(__file__).parent / "microservices/ms-reclamations/keycloak/travelguard-realm.json"
    for user in json.loads(realm.read_text(encoding="utf8"))["users"]:
        tokens[user["realmRoles"][0]] = login(user)
    tag = "DEMO-" + uuid4().hex[:8]
    print(tag)
    today = datetime.now(timezone.utc).date()
    dest = call(manager, "voyage/api/destinations", dict(country="France", city=tag, description=tag))
    trip = dict(destination={"id": dest["id"]}, departureDate=str(today),
                returnDate=str(today + timedelta(days=7)))
    call(client, travel, dict(trip, returnDate=str(today - timedelta(days=1))), expected=(400, 422))
    t = call(client, travel, trip)
    print("Travel", t["id"], t["status"])
    c = call(manager, contract, dict(contractNumber=tag, travelId=t["id"]))
    assert c["status"] == "DRAFT"
    cp = contract + "/" + str(c["id"])
    call(manager, cp + "/finalize", method="PUT", expected=(400, 409, 422))
    g = call(manager, "assurance/api/guarantees", dict(name=tag, description=tag,
             coverageType="FRAIS_MEDICAUX", basePremium=30, coverageLimit=1000, deductible=100))
    link = cp + "/guarantees/" + str(g["id"])
    call(manager, link, {})
    call(manager, link, {}, expected=(400, 409))
    active = call(manager, cp + "/finalize", method="PUT")
    assert active["status"] == "ACTIVE" and active["premium"] == 30
    assert any(i["id"] == c["id"] for i in call(client, contract + "/mine"))
    claim = dict(contractId=c["id"], travelId=t["id"], claimType="MEDICAL_EXPENSES",
                 description=tag + " consultation médicale", incidentDate=str(today), requestedAmount=1000)
    call(client, claims, dict(claim, requestedAmount=1500), expected=(422,))
    call(client, claims, dict(claim, requestedAmount=-1), expected=(400,))
    call(client, claims, dict(claim, incidentDate=str(today + timedelta(days=1))), expected=(400,))
    item = call(client, claims, claim)
    assert item["status"] == "SUBMITTED"
    path = claims + "/" + str(item["id"])
    scored = wait_for(lambda: call(manager, path), lambda x: x.get("riskScore") is not None)
    print("AI", scored["riskScore"], scored["riskLevel"])
    def transition(status, role=manager, expected=(200,)):
        return call(role, path + "/status", dict(status=status, comment=tag), "PUT", expected)
    transition("APPROVED", client, (403,))
    transition("IN_REVIEW")
    transition("APPROVED")
    pay = payouts + "/" + str(item["id"])
    wait_for(lambda: call(manager, payouts), lambda rows: any(
        r["claimId"] == item["id"] and r["status"] == "PENDING" for r in rows))
    reference = dict(reference=tag)
    call(manager, pay + "/payment", reference, expected=(409,))
    call("AGENT", pay + "/calculate", method="POST", expected=(403,))
    result = call(manager, pay + "/calculate", method="POST")
    print("Compensation", result["approvedAmount"])
    assert result["approvedAmount"] == 900 and result["status"] == "CALCULATED"
    paid = call(manager, pay + "/payment", reference)
    assert paid["status"] == "PAID"
    # Compare persisted timestamps at the database's precision.
    stored = call(manager, pay)
    assert stored["paymentReference"] == tag and stored["approvedAmount"] == 900
    assert call(manager, pay + "/payment", reference) == stored
    call(manager, pay + "/payment", dict(reference=tag + "-2"), expected=(409,))
    assert call(manager, pay) == stored
    assert sum(r["claimId"] == item["id"] and r["status"] == "PAID"
               for r in call(client, payouts + "/mine")) == 1
    print("PASS", tag)


if __name__ == "__main__":
    run()
