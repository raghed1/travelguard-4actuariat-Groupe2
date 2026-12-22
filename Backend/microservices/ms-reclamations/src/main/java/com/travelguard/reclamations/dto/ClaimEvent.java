package com.travelguard.reclamations.dto;

import com.travelguard.reclamations.model.Claim;
import com.travelguard.reclamations.model.ClaimType;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Evenement publie par MS3 sur l'exchange travelguard.events (JSON).
 *  - type "ClaimCreated"  (routing key claim.created)  : lu par MS5 (IA) pour calculer le score de risque ;
 *  - type "ClaimApproved" (routing key claim.approved) : lu par MS4 pour calculer l'indemnisation.
 *
 * Exemple :
 * { "eventId": "7b1e...", "type": "ClaimCreated", "occurredAt": "2026-11-08T20:15:00Z",
 *   "claimId": 45, "clientId": "9f1c...", "contractId": 12, "travelId": 3,
 *   "claimType": "MEDICAL_EXPENSES", "incidentDate": "2026-11-05", "requestedAmount": 1500.0 }
 *
 * @param eventId identifiant unique : un consommateur l'utilise pour ignorer un message recu deux fois
 */
public record ClaimEvent(String eventId,
                         String type,
                         Instant occurredAt,
                         Long claimId,
                         String clientId,
                         Long contractId,
                         Long travelId,
                         ClaimType claimType,
                         LocalDate incidentDate,
                         Double requestedAmount) {

    public static final String CLAIM_CREATED = "ClaimCreated";
    public static final String CLAIM_APPROVED = "ClaimApproved";

    public static ClaimEvent of(String type, Claim claim) {
        return new ClaimEvent(UUID.randomUUID().toString(), type, Instant.now(),
                claim.getId(), claim.getClientId(), claim.getContractId(), claim.getTravelId(),
                claim.getClaimType(), claim.getIncidentDate(), claim.getRequestedAmount());
    }
}
