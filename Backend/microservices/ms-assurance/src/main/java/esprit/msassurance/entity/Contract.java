package esprit.msassurance.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "contracts")
@Getter
@Setter
public class Contract {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String contractNumber;

    // ID du client géré par un autre microservice
    @Column(nullable = false)
    private Long clientId;

    private String ownerSubject;

    // ID du voyage géré par MS Voyage
    @Column(nullable = false, unique = true)
    private Long travelId;

    private String destination;

    private LocalDate startDate;

    private LocalDate endDate;

    // Prime totale calculée automatiquement
    @NotNull
    @PositiveOrZero
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal premium = BigDecimal.ZERO;

    // Plafond total calculé automatiquement
    @NotNull
    @PositiveOrZero
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal coverageLimit = BigDecimal.ZERO;

    // Franchise totale calculée automatiquement
    @NotNull
    @PositiveOrZero
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal deductible = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContractStatus status = ContractStatus.DRAFT;

    // Un contrat peut posséder plusieurs garanties
    @OneToMany(
            mappedBy = "contract",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    private List<ContractGuarantee> contractGuarantees = new ArrayList<>();
}