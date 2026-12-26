package com.esprit.msvoyage.repository;


import com.esprit.msvoyage.entity.Travel;
import com.esprit.msvoyage.entity.TravelStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TravelRepository extends JpaRepository<Travel, Long> {

    List<Travel> findByClientId(Long clientId);

    List<Travel> findByOwnerSubject(String ownerSubject);

    List<Travel> findByStatus(TravelStatus status);
}