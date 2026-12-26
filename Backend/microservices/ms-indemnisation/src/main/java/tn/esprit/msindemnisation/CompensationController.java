package tn.esprit.msindemnisation;

import feign.FeignException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/compensations")
public class CompensationController {
    private final Compensations records;
    private final ClaimsClient claims;
    private final AssuranceClient assurance;

    public CompensationController(Compensations records, ClaimsClient claims, AssuranceClient assurance) {
        this.records = records;
        this.claims = claims;
        this.assurance = assurance;
    }

    @GetMapping("/mine")
    public List<Compensation> mine(@AuthenticationPrincipal Jwt jwt) {
        return records.findByClientId(jwt.getSubject());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('AGENT','GESTIONNAIRE','ADMIN')")
    public List<Compensation> all() {
        return records.findAll();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('AGENT','GESTIONNAIRE','ADMIN')")
    public Compensation get(@PathVariable Long id) {
        return records.findById(id).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    // Also supports recovery if the approval predates queue creation.
    @PostMapping("/{id}/calculate")
    @PreAuthorize("hasAnyRole('GESTIONNAIRE','ADMIN')")
    public Compensation calculate(@PathVariable Long id) {
        var item = records.findById(id).orElseGet(Compensation::new);
        if (!"PENDING".equals(item.status)) return item;
        var claim = claims.get(id);
        if (!id.equals(claim.id()) || !"APPROVED".equals(claim.status()) ||
                claim.requestedAmount() == null || claim.requestedAmount().signum() <= 0 ||
                claim.clientId() == null || claim.contractId() == null || claim.travelId() == null) {
            throw new ResponseStatusException(CONFLICT, "An approved claim is required");
        }
        var contract = assurance.get(claim.contractId());
        if (!claim.contractId().equals(contract.id()) || !claim.travelId().equals(contract.travelId())
                || !"ACTIVE".equals(contract.status()) || contract.contractGuarantees() == null) {
            throw new ResponseStatusException(CONFLICT, "Invalid contract");
        }
        String coverage = switch (claim.claimType()) {
            case "MEDICAL_EXPENSES" -> "FRAIS_MEDICAUX";
            case "TRIP_CANCELLATION" -> "ANNULATION";
            case "BAGGAGE_LOSS" -> "PERTE_BAGAGES";
            default -> throw new ResponseStatusException(CONFLICT, "Unsupported claim type");
        };
        BigDecimal limit = BigDecimal.ZERO;
        BigDecimal deductible = BigDecimal.ZERO;
        for (var line : contract.contractGuarantees()) {
            if (line.guarantee() == null || !coverage.equals(line.guarantee().coverageType())) continue;
            if (line.coverageLimit() == null || line.coverageLimit().signum() <= 0 ||
                    line.deductible() == null || line.deductible().signum() < 0) {
                throw new ResponseStatusException(CONFLICT, "Invalid guarantee");
            }
            limit = limit.add(line.coverageLimit());
            deductible = deductible.add(line.deductible());
        }
        if (limit.signum() == 0) throw new ResponseStatusException(CONFLICT, "No matching coverage");
        item.claimId = id;
        item.clientId = claim.clientId();
        item.contractId = claim.contractId();
        item.claimType = claim.claimType();
        item.requestedAmount = claim.requestedAmount().setScale(2, RoundingMode.HALF_UP);
        item.coverageLimit = limit;
        item.deductible = deductible;
        item.approvedAmount = item.requestedAmount.min(limit).subtract(deductible)
                .max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        item.status = item.approvedAmount.signum() == 0 ? "NO_PAYOUT" : "CALCULATED";
        item.calculatedAt = Instant.now();
        return records.saveAndFlush(item);
    }

    public record Payment(String reference) {}

    @PostMapping("/{id}/payment")
    @Transactional
    @PreAuthorize("hasAnyRole('GESTIONNAIRE','ADMIN')")
    public Compensation pay(@PathVariable Long id, @RequestBody Payment payment) {
        if (payment.reference() == null || payment.reference().isBlank() || payment.reference().length() > 255)
            throw new ResponseStatusException(BAD_REQUEST);
        var item = get(id);
        String reference = payment.reference().strip();
        if (reference.equals(item.paymentReference)) return item;
        if (!"CALCULATED".equals(item.status)) throw new ResponseStatusException(CONFLICT);
        item.paymentReference = reference;
        item.paidAt = Instant.now();
        item.status = "PAID";
        return records.saveAndFlush(item);
    }

    @ExceptionHandler({DataIntegrityViolationException.class, OptimisticLockingFailureException.class})
    @ResponseStatus(CONFLICT)
    void conflict() {}

    @ExceptionHandler(FeignException.class)
    void upstream(FeignException error) {
        throw new ResponseStatusException(switch (error.status()) {
            case 401 -> UNAUTHORIZED;
            case 403 -> FORBIDDEN;
            case 404 -> NOT_FOUND;
            default -> SERVICE_UNAVAILABLE;
        }, "Upstream request failed");
    }
}
