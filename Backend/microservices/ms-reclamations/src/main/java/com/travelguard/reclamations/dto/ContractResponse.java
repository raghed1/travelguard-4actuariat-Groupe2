package com.travelguard.reclamations.dto;

import java.util.List;

/**
 * Reponse de ms-assurance (MS1) a : GET /api/contracts/{id}
 * Les cles doivent etre exactement celles du JSON renvoye par MS1 (les champs en plus sont ignores).
 *
 * Exemple :
 * { "id": 12, "travelId": 3, "status": "ACTIVE",
 *   "contractGuarantees": [ { "coverageLimit": 3000.00, "guarantee": { "coverageType": "FRAIS_MEDICAUX" } } ] }
 *
 * @param travelId           voyage assure par ce contrat (un seul contrat par voyage dans MS1)
 * @param status             DRAFT, ACTIVE, CANCELLED ou EXPIRED
 * @param contractGuarantees garanties du contrat, avec le plafond applique a ce contrat
 */
public record ContractResponse(Long id,
                               Long travelId,
                               String status,
                               List<ContractGuarantee> contractGuarantees) {

    public record ContractGuarantee(Double coverageLimit, Guarantee guarantee) {
    }

    public record Guarantee(String coverageType) {
    }

    public boolean isActive() {
        return "ACTIVE".equals(status);
    }

    /** Garanties du contrat pour ce type de couverture (liste vide = sinistre non couvert). */
    public List<ContractGuarantee> guaranteesFor(String coverageType) {
        if (contractGuarantees == null) {
            return List.of();
        }
        return contractGuarantees.stream()
                .filter(g -> g.guarantee() != null && coverageType.equals(g.guarantee().coverageType()))
                .toList();
    }
}
