
package com.esprit.apigateway.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class FallbackController {

    @RequestMapping("/fallback/voyage")
    public ResponseEntity<Map<String, Object>> voyageFallback() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "message", "Service Voyage temporairement indisponible",
                "degraded", true
        ));
    }

    @RequestMapping("/fallback/assurance")
    public ResponseEntity<Map<String, Object>> assuranceFallback() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "message", "Service Assurance temporairement indisponible",
                "degraded", true
        ));
    }

    @RequestMapping("/fallback/indemnisation")
    public ResponseEntity<Map<String, Object>> indemnisationFallback() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "service", "ms-indemnisation",
                "message", "Service Indemnisation temporairement indisponible",
                "degraded", true
        ));
    }

    @RequestMapping("/fallback/reclamation")
    public ResponseEntity<Map<String, Object>> reclamationFallback() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "service", "ms-reclamation",
                "message", "Service Reclamation temporairement indisponible",
                "degraded", true
        ));
    }

    @RequestMapping("/fallback/ai")
    public ResponseEntity<Map<String, Object>> aiFallback() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "service", "travelguard-ai",
                "message", "TravelGuard AI service temporarily unavailable",
                "degraded", true
        ));
    }
}
