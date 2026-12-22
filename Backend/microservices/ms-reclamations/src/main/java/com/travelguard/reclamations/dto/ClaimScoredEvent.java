package com.travelguard.reclamations.dto;

/**
 * Evenement publie par MS5 (IA) avec la routing key claim.scored, consomme par MS3.
 * MS5 doit publier en JSON (content_type = "application/json") avec exactement ces cles :
 *
 * { "eventId": "c41a...", "type": "ClaimScored", "claimId": 45,
 *   "riskScore": 0.82, "riskLevel": "HIGH" }
 */
public record ClaimScoredEvent(String eventId,
                               String type,
                               Long claimId,
                               Double riskScore,
                               String riskLevel) {
}
