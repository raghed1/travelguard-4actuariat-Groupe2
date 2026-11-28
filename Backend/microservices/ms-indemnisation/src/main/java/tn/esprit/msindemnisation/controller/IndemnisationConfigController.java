package tn.esprit.msindemnisation.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Small diagnostic endpoint for verifying Eureka registration and gateway balancing. */
@RestController
public class IndemnisationConfigController {

    @Value("${server.port}")
    private String serverPort;

    @Value("${spring.application.name}")
    private String serviceName;

    @GetMapping("/config-check")
    public Map<String, String> configCheck() {
        return Map.of(
                "service", serviceName,
                "status", "UP",
                "instancePort", serverPort
        );
    }
}
