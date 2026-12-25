
from risk_scoring import calculate_risk

contract = {
    "contractId": 8,
    "contractNumber": "contrat1",
    "clientId": 25,
    "travelId": 4,
    "destination": "Tunis - Djerba",
    "startDate": "2027-03-10",
    "endDate": "2027-03-23",
    "premium": 130.0,
    "coverageLimit": 15000.0,
    "deductible": 140.0,
    "status": "ACTIVE"
}

result = calculate_risk(contract)

print("========== SCORING TRAVELGUARD ==========")
print("Contract ID :", result["contractId"])
print("Risk Score  :", result["riskScore"], "/ 100")
print("Risk Level  :", result["riskLevel"])
print("Duration    :", result["durationDays"], "days")
print("Reasons     :", result["reasons"])
print("========================================")