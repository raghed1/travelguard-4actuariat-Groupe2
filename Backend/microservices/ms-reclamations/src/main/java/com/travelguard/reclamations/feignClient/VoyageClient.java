package com.travelguard.reclamations.feignClient;

import com.travelguard.reclamations.dto.TravelResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Client HTTP declaratif vers MS2 (voyage).
 * name = spring.application.name de MS2 dans Eureka : aucune URL ni port en dur.
 */
@FeignClient(name = "voyage")
public interface VoyageClient {

    /** Chemin exact du controleur de MS2 (appel direct a l'instance, sans passer par la Gateway). */
    @GetMapping("/api/travels/{id}")
    TravelResponse getTravel(@PathVariable("id") Long travelId);
}
