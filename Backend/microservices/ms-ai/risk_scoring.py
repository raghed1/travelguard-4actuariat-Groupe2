
from datetime import date

def calculate_risk(contract: dict) -> dict:
    """
    Scoring métier provisoire TravelGuard.
    Score compris entre 0 et 100.
    Un score élevé signifie un risque plus important pour l'assureur.
    """

    score = 0
    reasons = []

    # 1. Durée du voyage
    start_date = date.fromisoformat(contract["startDate"])
    end_date = date.fromisoformat(contract["endDate"])

    duration = (end_date - start_date).days

    if duration > 30:
        score += 25
        reasons.append("Voyage de longue durée")
    elif duration > 15:
        score += 15
        reasons.append("Durée du voyage relativement longue")
    elif duration > 7:
        score += 10
        reasons.append("Durée du voyage modérée")

    # 2. Plafond de couverture
    coverage = float(contract["coverageLimit"])

    if coverage > 20000:
        score += 30
        reasons.append("Plafond de couverture très élevé")
    elif coverage > 10000:
        score += 20
        reasons.append("Plafond de couverture élevé")
    elif coverage > 5000:
        score += 10
        reasons.append("Plafond de couverture modéré")

    # 3. Franchise
    deductible = float(contract["deductible"])

    if coverage > 0:
        deductible_ratio = deductible / coverage

        if deductible_ratio < 0.01:
            score += 25
            reasons.append("Franchise très faible par rapport à la couverture")
        elif deductible_ratio < 0.05:
            score += 15
            reasons.append("Franchise relativement faible")
        elif deductible_ratio < 0.10:
            score += 5

    # 4. Rapport prime / couverture
    premium = float(contract["premium"])

    if coverage > 0:
        premium_ratio = premium / coverage

        if premium_ratio < 0.01:
            score += 20
            reasons.append("Prime faible par rapport au plafond de couverture")
        elif premium_ratio < 0.03:
            score += 10
            reasons.append("Rapport prime / couverture modéré")

    # Limitation du score à 100
    score = min(score, 100)

    # Classification
    if score < 30:
        level = "FAIBLE"
    elif score < 60:
        level = "MOYEN"
    else:
        level = "ELEVE"

    return {
        "contractId": contract["contractId"],
        "riskScore": score,
        "riskLevel": level,
        "durationDays": duration,
        "reasons": reasons
    }