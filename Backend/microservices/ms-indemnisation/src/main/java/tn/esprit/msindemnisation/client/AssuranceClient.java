package tn.esprit.msindemnisation.client;

import tn.esprit.msindemnisation.dto.ContractResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "ms-assurance")
public interface AssuranceClient {
    @GetMapping("/api/contracts/{id}")
    ContractResponse get(@PathVariable("id") Long id);
}
