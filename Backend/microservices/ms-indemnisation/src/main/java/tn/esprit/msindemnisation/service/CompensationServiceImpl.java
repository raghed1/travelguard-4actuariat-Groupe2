package tn.esprit.msindemnisation.service;

import tn.esprit.msindemnisation.client.AssuranceClient;
import tn.esprit.msindemnisation.client.ClaimsClient;
import tn.esprit.msindemnisation.dto.Approval;
import tn.esprit.msindemnisation.entity.Compensation;
import tn.esprit.msindemnisation.exception.CompensationConflict;
import tn.esprit.msindemnisation.repository.CompensationRepository;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CompensationServiceImpl implements CompensationService {
    private final CompensationRepository records;
    private final ClaimsClient claims;
    private final AssuranceClient assurance;

    public CompensationServiceImpl(CompensationRepository records, ClaimsClient claims, AssuranceClient assurance) {
        this.records = records;
        this.claims = claims;
        this.assurance = assurance;
    }

    @Override
    public List<Compensation> findByClient(String clientId) {
        return records.findByClientId(clientId);
    }

    @Override
    public List<Compensation> findAll() {
        return records.findAll();
    }

    @Override
    public Compensation get(Long id) {
        return records.findById(id).orElseThrow(() -> new EntityNotFoundException("Compensation " + id));
    }

    @Override
    @Transactional
    public void registerApproval(Approval event) {
        if (!"ClaimApproved".equals(event.type()) || event.claimId() == null ||
                event.clientId() == null || event.clientId().isBlank() ||
                event.contractId() == null || event.claimType() == null) {
            throw new IllegalArgumentException("Invalid ClaimApproved");
        }
        if (records.existsById(event.claimId())) return;
        var item = new Compensation();
        item.claimId = event.claimId();
        item.clientId = event.clientId();
        item.contractId = event.contractId();
        item.claimType = event.claimType();
        records.save(item);
    }

    // Recover approvals that predate the queue without holding a transaction across HTTP calls.
    @Override
    public Compensation calculate(Long id) {
        var item = records.findById(id).orElseGet(Compensation::new);
        if (!"PENDING".equals(item.status)) return item;
        var claim = claims.get(id);
        if (!id.equals(claim.id()) || !"APPROVED".equals(claim.status()) ||
                claim.requestedAmount() == null || claim.requestedAmount().signum() <= 0 ||
                claim.clientId() == null || claim.contractId() == null || claim.travelId() == null) {
            throw new CompensationConflict("An approved claim is required");
        }
        var contract = assurance.get(claim.contractId());
        if (!claim.contractId().equals(contract.id()) || !claim.travelId().equals(contract.travelId())
                || !"ACTIVE".equals(contract.status()) || contract.contractGuarantees() == null) {
            throw new CompensationConflict("Invalid contract");
        }
        String coverage = switch (claim.claimType()) {
            case "MEDICAL_EXPENSES" -> "FRAIS_MEDICAUX";
            case "TRIP_CANCELLATION" -> "ANNULATION";
            case "BAGGAGE_LOSS" -> "PERTE_BAGAGES";
            default -> throw new CompensationConflict("Unsupported claim type");
        };
        BigDecimal limit = BigDecimal.ZERO;
        BigDecimal deductible = BigDecimal.ZERO;
        for (var line : contract.contractGuarantees()) {
            if (line.guarantee() == null || !coverage.equals(line.guarantee().coverageType())) continue;
            if (line.coverageLimit() == null || line.coverageLimit().signum() <= 0 ||
                    line.deductible() == null || line.deductible().signum() < 0) {
                throw new CompensationConflict("Invalid guarantee");
            }
            limit = limit.add(line.coverageLimit());
            deductible = deductible.add(line.deductible());
        }
        if (limit.signum() == 0) throw new CompensationConflict("No matching coverage");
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

    @Override
    @Transactional
    public Compensation pay(Long id, String paymentReference) {
        if (paymentReference == null || paymentReference.isBlank() || paymentReference.length() > 255)
            throw new IllegalArgumentException("Invalid payment reference");
        var item = get(id);
        String reference = paymentReference.strip();
        if (reference.equals(item.paymentReference)) return item;
        if (!"CALCULATED".equals(item.status)) throw new CompensationConflict("Payment requires a calculated compensation");
        item.paymentReference = reference;
        item.paidAt = Instant.now();
        item.status = "PAID";
        return records.saveAndFlush(item);
    }

}
