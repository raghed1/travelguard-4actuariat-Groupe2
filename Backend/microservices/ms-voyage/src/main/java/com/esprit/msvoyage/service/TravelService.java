
package com.esprit.msvoyage.service;

import com.esprit.msvoyage.entity.Travel;
import com.esprit.msvoyage.entity.TravelStatus;
import com.esprit.msvoyage.entity.Destination;

import com.esprit.msvoyage.repository.TravelRepository;
import com.esprit.msvoyage.repository.DestinationRepository;

import com.esprit.msvoyage.dto.TravelCreatedEvent;
import com.esprit.msvoyage.messaging.TravelRabbitMQProducer;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
public class TravelService {

    private final TravelRepository travelRepository;
    private final DestinationRepository destinationRepository;
    private final TravelRabbitMQProducer rabbitMQProducer;

    public TravelService(
            TravelRepository travelRepository,
            DestinationRepository destinationRepository,
            TravelRabbitMQProducer rabbitMQProducer) {

        this.travelRepository = travelRepository;
        this.destinationRepository = destinationRepository;
        this.rabbitMQProducer = rabbitMQProducer;
    }

    // CREATE
    public Travel createTravel(Travel travel) {

        // 1. Vérification des dates
        if (travel.getDepartureDate() == null
                || travel.getReturnDate() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Les dates de départ et de retour sont obligatoires"
            );
        }

        if (travel.getDepartureDate().isBefore(LocalDate.now())
                || travel.getReturnDate().isBefore(travel.getDepartureDate())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Dates de voyage invalides"
            );
        }

        // 2. Vérifier que la destination est fournie
        if (travel.getDestination() == null
                || travel.getDestination().getId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La destination est obligatoire"
            );
        }

        // 3. Récupérer la destination complète depuis PostgreSQL
        Destination destination = destinationRepository
                .findById(travel.getDestination().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Destination introuvable"
                ));

        // 4. Associer la destination complète au voyage
        travel.setDestination(destination);
        travel.setStatus(TravelStatus.PLANNED);

        // 5. Sauvegarder le voyage
        Travel savedTravel = travelRepository.save(travel);

        // 6. Debug destination
        System.out.println("========== DESTINATION DEBUG ==========");
        System.out.println("Destination ID : " + destination.getId());
        System.out.println("Country : " + destination.getCountry());
        System.out.println("City : " + destination.getCity());
        System.out.println("Description : " + destination.getDescription());
        System.out.println("=======================================");

        // 7. Construire l'événement envoyé à MS AI
        TravelCreatedEvent event = new TravelCreatedEvent(
                savedTravel.getId(),
                savedTravel.getClientId(),

                destination.getId(),
                destination.getCountry(),
                destination.getCity(),
                destination.getDescription(),

                savedTravel.getDepartureDate(),
                savedTravel.getReturnDate(),

                savedTravel.getStatus()
        );

        // 8. Publier le message RabbitMQ
        rabbitMQProducer.publishTravelCreated(event);

        // 9. Retourner le voyage créé
        return savedTravel;
    }

    // READ ALL
    public List<Travel> getAllTravels() {
        return travelRepository.findAll();
    }

    // READ BY ID
    public Travel getTravelById(Long id) {
        return travelRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Voyage introuvable avec ID : " + id
                ));
    }

    // READ MINE (ownerSubject = "sub" du jeton Keycloak)
    public List<Travel> getTravelsByOwner(String ownerSubject) {
        return travelRepository.findByOwnerSubject(ownerSubject);
    }

    // READ BY CLIENT
    public List<Travel> getTravelsByClient(Long clientId) {
        return travelRepository.findByClientId(clientId);
    }

    // UPDATE
    public Travel updateTravel(Long id, Travel updatedTravel) {

        Travel existingTravel = getTravelById(id);

        existingTravel.setClientId(updatedTravel.getClientId());

        if (updatedTravel.getDestination() != null
                && updatedTravel.getDestination().getId() != null) {

            Destination destination = destinationRepository
                    .findById(updatedTravel.getDestination().getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Destination introuvable"
                    ));

            existingTravel.setDestination(destination);
        }

        existingTravel.setDepartureDate(updatedTravel.getDepartureDate());
        existingTravel.setReturnDate(updatedTravel.getReturnDate());

        return travelRepository.save(existingTravel);
    }

    // UPDATE STATUS
    public Travel updateTravelStatus(Long id, TravelStatus status) {

        Travel travel = getTravelById(id);

        travel.setStatus(status);

        return travelRepository.save(travel);
    }

    // DELETE
    public void deleteTravel(Long id) {

        Travel travel = getTravelById(id);

        travelRepository.delete(travel);
    }
}