package esprit.msassurance.dto;



import java.time.LocalDate;

public record TravelResponse(
        Long id,
        Long clientId,
        String ownerSubject,
        LocalDate departureDate,
        LocalDate returnDate,
        String status,
        DestinationResponse destination
) {
}