package tn.esprit.msindemnisation.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
public class Compensation {
    @Id public Long claimId;
    @Version private Long version;
    @Column(nullable = false) public String clientId;
    public Long contractId;
    public String claimType;
    public Instant createdAt = Instant.now();
    public String status = "PENDING";
    public BigDecimal requestedAmount;
    public BigDecimal coverageLimit;
    public BigDecimal deductible;
    public BigDecimal approvedAmount;
    public Instant calculatedAt;
    @Column(unique = true) public String paymentReference;
    public Instant paidAt;
}
