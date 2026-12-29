package tn.esprit.msindemnisation.client;

import tn.esprit.msindemnisation.dto.ClaimResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "ms-reclamation")
public interface ClaimsClient {
    @GetMapping("/claims/{id}")
    ClaimResponse get(@PathVariable("id") Long id);
}
