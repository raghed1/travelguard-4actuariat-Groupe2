package tn.esprit.msindemnisation;

import java.math.BigDecimal;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "ms-reclamation")
public interface ClaimsClient {
    record Claim(Long id, String clientId, Long contractId, Long travelId,
                 String claimType, String status, BigDecimal requestedAmount) {}

    @GetMapping("/claims/{id}")
    Claim get(@PathVariable("id") Long id);
}
