package com.esprit.msvoyage.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Travel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ID du client provenant du microservice client
    private Long clientId;

    // Relation avec Destination
    @ManyToOne
    @JoinColumn(name = "destination_id", nullable = false)
    private Destination destination;

    private LocalDate departureDate;

    private LocalDate returnDate;

    @Enumerated(EnumType.STRING)
    private TravelStatus status;
}