package esprit.msassurance.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(
        name = "contract_guarantees",
        uniqueConstraints = {
                @UniqueConstraint(
                        columnNames = {"contract_id", "guarantee_id"}
                )
        }
)
@Getter
@Setter
public class ContractGuarantee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Plusieurs garanties peuvent appartenir au même contrat
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contract_id", nullable = false)
    @JsonIgnore
    private Contract contract;

    // Une garantie peut être utilisée dans plusieurs contrats
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "guarantee_id", nullable = false)
    private Guarantee guarantee;

    // Plafond appliqué au contrat (snapshot)
    @NotNull
    @PositiveOrZero
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal coverageLimit;

    // Franchise appliquée au contrat (snapshot)
    @NotNull
    @PositiveOrZero
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal deductible;

    // Prime appliquée au contrat (snapshot)
    @NotNull
    @PositiveOrZero
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal premium;
}