package esprit.msassurance.dto;



public record ContractRequest(
        String contractNumber,
        Long clientId,
        Long travelId
) {
}