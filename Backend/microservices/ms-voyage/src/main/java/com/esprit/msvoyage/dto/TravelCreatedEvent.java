
package com.esprit.msvoyage.dto;

import com.esprit.msvoyage.entity.TravelStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TravelCreatedEvent {

    private Long travelId;
    private Long clientId;

    private Long destinationId;
    private String country;
    private String city;
    private String description;

    private LocalDate departureDate;
    private LocalDate returnDate;

    private TravelStatus status;
}