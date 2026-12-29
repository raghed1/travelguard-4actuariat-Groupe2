package tn.esprit.msindemnisation.controller;

import tn.esprit.msindemnisation.dto.Payment;
import tn.esprit.msindemnisation.entity.Compensation;
import tn.esprit.msindemnisation.service.CompensationService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/compensations")
public class CompensationController {
    private final CompensationService service;

    public CompensationController(CompensationService service) {
        this.service = service;
    }

    @GetMapping("/mine")
    public List<Compensation> mine(@AuthenticationPrincipal Jwt jwt) {
        return service.findByClient(jwt.getSubject());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('AGENT','GESTIONNAIRE','ADMIN')")
    public List<Compensation> all() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('AGENT','GESTIONNAIRE','ADMIN')")
    public Compensation get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping("/{id}/calculate")
    @PreAuthorize("hasAnyRole('GESTIONNAIRE','ADMIN')")
    public Compensation calculate(@PathVariable Long id) {
        return service.calculate(id);
    }

    @PostMapping("/{id}/payment")
    @PreAuthorize("hasAnyRole('GESTIONNAIRE','ADMIN')")
    public Compensation pay(@PathVariable Long id, @RequestBody Payment payment) {
        return service.pay(id, payment.reference());
    }
}
