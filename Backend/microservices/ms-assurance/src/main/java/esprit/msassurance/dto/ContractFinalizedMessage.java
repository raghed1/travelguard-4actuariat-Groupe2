package esprit.msassurance.dto;


import java.math.BigDecimal;
import java.time.LocalDate;

public record ContractFinalizedMessage(
        Long contractId,
        String contractNumber,
        Long clientId,
        Long travelId,
        String destination,
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal premium,
        BigDecimal coverageLimit,
        BigDecimal deductible,
        String status
) {
}