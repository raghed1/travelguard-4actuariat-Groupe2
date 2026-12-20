package esprit.msassurance.client;

;

import esprit.msassurance.dto.TravelResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "voyage")
public interface TravelClient {

    @GetMapping("/api/travels/{id}")
    TravelResponse getTravelById(@PathVariable("id") Long id);
}
