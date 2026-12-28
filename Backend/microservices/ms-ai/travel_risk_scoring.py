
from datetime import date

def calculate_travel_risk(travel: dict) -> dict:

    score = 0
    reasons = []
    recommendations = []

    departure_date = date.fromisoformat(
        travel["departureDate"]
    )

    return_date = date.fromisoformat(
        travel["returnDate"]
    )

    duration = (return_date - departure_date).days

    country = travel.get("country") or "Inconnu"
    city = travel.get("city") or "Inconnue"
    description = travel.get("description") or ""

    description_lower = description.lower()

    # 1. Analyse de la durée
    if duration <= 7:
        score += 10
        reasons.append("Voyage de courte durée")

    elif duration <= 15:
        score += 20
        reasons.append("Voyage de durée moyenne")

    else:
        score += 30
        reasons.append("Voyage de longue durée")

    # 2. Analyse des caractéristiques de la destination
    if any(word in description_lower for word in [
        "aventure",
        "montagne",
        "randonnée",
        "ski",
        "escalade"
    ]):
        score += 15
        reasons.append(
            "Activités potentiellement exposées à des risques physiques"
        )

        recommendations.append(
            "Vérifier la couverture des activités sportives et d'aventure"
        )

    if any(word in description_lower for word in [
        "plage",
        "mer",
        "bateau",
        "plongée"
    ]):
        score += 10
        reasons.append(
            "Destination avec activités maritimes"
        )

        recommendations.append(
            "Vérifier les garanties couvrant les activités nautiques"
        )

    if any(word in description_lower for word in [
        "désert",
        "safari",
        "camping"
    ]):
        score += 15
        reasons.append(
            "Destination avec activités en milieu naturel"
        )

        recommendations.append(
            "Prévoir les mesures de sécurité adaptées aux activités en milieu naturel"
        )

    # 3. Recommandations générales
    recommendations.append(
        "Vérifier les garanties d'assurance avant le départ"
    )

    recommendations.append(
        "Conserver les documents de voyage en lieu sûr"
    )

    recommendations.append(
        f"Consulter les conseils officiels de voyage pour {country}"
    )

    # 4. Classification
    score = min(score, 100)

    if score < 30:
        risk_level = "FAIBLE"

    elif score < 60:
        risk_level = "MOYEN"

    else:
        risk_level = "ELEVE"

    return {
        "travelId": travel["travelId"],
        "clientId": travel.get("clientId"),
        "destinationId": travel["destinationId"],
        "country": country,
        "city": city,
        "destination": f"{city}, {country}",
        "riskScore": score,
        "riskLevel": risk_level,
        "durationDays": duration,
        "reasons": reasons,
        "recommendations": recommendations
    }
