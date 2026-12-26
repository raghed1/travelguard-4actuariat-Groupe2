package tn.esprit.msindemnisation;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "ms-assurance")
public interface AssuranceClient {
    record Guarantee(String coverageType) {}
    record Line(Guarantee guarantee, BigDecimal coverageLimit, BigDecimal deductible) {}
    record Contract(Long id, Long travelId, String status, List<Line> contractGuarantees) {}

    @GetMapping("/api/contracts/{id}")
    Contract get(@PathVariable("id") Long id);
}
