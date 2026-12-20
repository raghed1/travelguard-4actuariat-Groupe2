package esprit.msassurance.dto;


public record DestinationResponse(
        Long id,
        String country,
        String city,
        String description
) {
}