package tn.esprit.msindemnisation.dto;

import java.math.BigDecimal;
import java.util.List;

public record ContractResponse(Long id, Long travelId, String status, List<ContractResponse.Line> contractGuarantees) {
    public record Guarantee(String coverageType) {}
    public record Line(Guarantee guarantee, BigDecimal coverageLimit, BigDecimal deductible) {}
}
