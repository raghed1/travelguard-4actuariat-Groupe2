"""Check the local demo realm and read-only gateway routes without logging tokens."""
import json
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def login(user):
    data = urlencode(dict(client_id="travelguard-postman", grant_type="password",
                          username=user["username"], password=user["credentials"][0]["value"]))
    url = "http://localhost:8180/realms/travelguard/protocol/openid-connect/token"
    with urlopen(url, data.encode(), timeout=15) as response:
        return json.load(response)["access_token"]


def check(path, expected, token=None):
    headers = {"Authorization": "Bearer " + token} if token else {}
    request = Request("http://localhost:4200/api/" + path, headers=headers)
    try:
        with urlopen(request, timeout=15) as response:
            status = response.status
            if status == 200 and not isinstance(json.load(response), list):
                raise ValueError("Expected a JSON list")
    except HTTPError as error:
        status = error.code
    print(path, status, "expected", expected)
    return status == expected


if __name__ == "__main__":
    realm = Path(__file__).parent / "microservices/ms-reclamations/keycloak/travelguard-realm.json"
    users = json.loads(realm.read_text(encoding="utf-8"))["users"]
    route = "indemnisation/compensations"
    ok = check(route, 401)
    for user in users:
        role = user["realmRoles"][0]
        print(role)
        token = login(user)
        ok &= check(route, 403 if role == "CLIENT" else 200, token)
        if role == "CLIENT":
            for path in (route, "voyage/api/travels", "assurance/api/contracts"):
                ok &= check(path + "/mine", 200, token)
    raise SystemExit(int(not ok))
