package tn.esprit.msindemnisation.dto;

import java.math.BigDecimal;

public record ClaimResponse(Long id, String clientId, Long contractId, Long travelId,
                 String claimType, String status, BigDecimal requestedAmount) {}
