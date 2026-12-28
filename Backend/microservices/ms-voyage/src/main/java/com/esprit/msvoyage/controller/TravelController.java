package com.esprit.msvoyage.controller;

import com.esprit.msvoyage.entity.Travel;
import com.esprit.msvoyage.entity.TravelStatus;
import com.esprit.msvoyage.service.TravelService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/travels")
public class TravelController {

    private final TravelService travelService;

    public TravelController(TravelService travelService) {
        this.travelService = travelService;
    }

    // CREATE
    @PostMapping
    public Travel createTravel(@RequestBody Travel travel,
            @org.springframework.security.core.annotation.AuthenticationPrincipal
            org.springframework.security.oauth2.jwt.Jwt jwt) {
        travel.setId(null);
        travel.setClientId(null);
        travel.setOwnerSubject(jwt.getSubject());
        return travelService.createTravel(travel);
    }

    // READ ALL
    @GetMapping
    public List<Travel> getAllTravels() {
        return travelService.getAllTravels();
    }

    // READ MINE : les voyages de l'utilisateur connecte
    @GetMapping("/mine")
    public List<Travel> getMyTravels(
            @org.springframework.security.core.annotation.AuthenticationPrincipal
            org.springframework.security.oauth2.jwt.Jwt jwt) {
        return travelService.getTravelsByOwner(jwt.getSubject());
    }

    // READ BY ID
    @GetMapping("/{id}")
    @org.springframework.security.access.prepost.PostAuthorize(
            "hasAnyRole('AGENT','GESTIONNAIRE','ADMIN') or returnObject.ownerSubject == authentication.name")
    public Travel getTravelById(@PathVariable Long id) {
        return travelService.getTravelById(id);
    }

    // READ BY CLIENT
    @GetMapping("/client/{clientId}")
    public List<Travel> getTravelsByClient(
            @PathVariable Long clientId) {
        return travelService.getTravelsByClient(clientId);
    }

    // UPDATE
    @PutMapping("/{id}")
    public Travel updateTravel(
            @PathVariable Long id,
            @RequestBody Travel travel) {
        return travelService.updateTravel(id, travel);
    }

    // UPDATE STATUS
    @PatchMapping("/{id}/status")
    public Travel updateTravelStatus(
            @PathVariable Long id,
            @RequestParam TravelStatus status) {
        return travelService.updateTravelStatus(id, status);
    }

    // DELETE
    @DeleteMapping("/{id}")
    public void deleteTravel(@PathVariable Long id) {
        travelService.deleteTravel(id);
    }
}