package esprit.msassurance.repository;


import esprit.msassurance.entity.Contract;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ContractRepository extends JpaRepository<Contract, Long> {

    Optional<Contract> findByContractNumber(String contractNumber);

    boolean existsByContractNumber(String contractNumber);

    List<Contract> findByClientId(Long clientId);

    List<Contract> findByOwnerSubject(String ownerSubject);

    List<Contract> findByTravelId(Long travelId);
    boolean existsByTravelId(Long travelId);
}