package com.esprit.msvoyage.service;


import com.esprit.msvoyage.entity.Travel;
import com.esprit.msvoyage.entity.TravelStatus;
import com.esprit.msvoyage.repository.TravelRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
public class TravelService {

    private final TravelRepository travelRepository;

    public TravelService(TravelRepository travelRepository) {
        this.travelRepository = travelRepository;
    }

    // CREATE
    public Travel createTravel(Travel travel) {

        if (travel.getDepartureDate() == null
                || travel.getReturnDate() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Les dates de départ et de retour sont obligatoires"
            );
        }

        if (travel.getDepartureDate().isBefore(LocalDate.now()) ||
                travel.getReturnDate().isBefore(travel.getDepartureDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Dates de voyage invalides"
            );
        }

        travel.setStatus(TravelStatus.PLANNED);

        return travelRepository.save(travel);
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

    // READ BY CLIENT
    public List<Travel> getTravelsByClient(Long clientId) {
        return travelRepository.findByClientId(clientId);
    }

    // UPDATE
    public Travel updateTravel(Long id, Travel updatedTravel) {

        Travel existingTravel = getTravelById(id);

        existingTravel.setClientId(updatedTravel.getClientId());
        existingTravel.setDestination(updatedTravel.getDestination());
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