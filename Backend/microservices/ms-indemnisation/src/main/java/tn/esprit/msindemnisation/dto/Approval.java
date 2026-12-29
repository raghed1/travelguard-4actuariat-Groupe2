package tn.esprit.msindemnisation.dto;

public record Approval(String type, Long claimId, String clientId, Long contractId, String claimType) {}
