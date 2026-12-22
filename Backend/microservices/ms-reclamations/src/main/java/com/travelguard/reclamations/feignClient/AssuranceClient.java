package com.travelguard.reclamations.feignClient;

import com.travelguard.reclamations.dto.ContractResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Client HTTP declaratif vers MS1 (assurance).
 * name = spring.application.name de MS1 dans Eureka : aucune URL ni port en dur.
 * Eureka + Spring Cloud LoadBalancer remplacent "ms-assurance" par l'adresse d'une instance.
 */
@FeignClient(name = "ms-assurance")
public interface AssuranceClient {

    /** Chemin exact du controleur de MS1 (appel direct a l'instance, sans passer par la Gateway). */
    @GetMapping("/api/contracts/{id}")
    ContractResponse getContract(@PathVariable("id") Long contractId);
}
