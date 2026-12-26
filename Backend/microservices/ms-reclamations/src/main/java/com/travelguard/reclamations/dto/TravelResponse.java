package com.travelguard.reclamations.dto;

import java.time.LocalDate;

/**
 * Reponse de voyage (MS2) a : GET /api/travels/{id}
 * Les cles doivent etre exactement celles du JSON renvoye par MS2 (les champs en plus sont ignores).
 *
 * Exemple attendu :
 * { "id": 3, "ownerSubject": "9f1c...", "departureDate": "2026-12-01",
 *   "returnDate": "2026-12-15", "status": "CONFIRMED" }
 */
public record TravelResponse(Long id,
                             String ownerSubject,
                             LocalDate departureDate,
                             LocalDate returnDate,
                             String status) {
}
