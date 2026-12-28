
package esprit.msassurance.service;

import esprit.msassurance.client.TravelClient;
import esprit.msassurance.dto.ContractRequest;
import esprit.msassurance.dto.TravelResponse;
import esprit.msassurance.entity.Contract;
import esprit.msassurance.entity.ContractGuarantee;
import esprit.msassurance.entity.ContractStatus;
import esprit.msassurance.repository.ContractGuaranteeRepository;
import esprit.msassurance.repository.ContractRepository;
import esprit.msassurance.dto.ContractFinalizedMessage;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ContractServiceImpl implements ContractService {

    private final ContractRepository contractRepository;
    private final TravelClient travelClient;
    private final ContractGuaranteeRepository contractGuaranteeRepository;
    private final ContractRabbitMQProducer contractRabbitMQProducer;

    // CREATE CONTRACT WITH OPENFEIGN
    @Override
    public Contract createContract(ContractRequest request) {

        // CHECK CONTRACT NUMBER
        if (request.contractNumber() == null ||
                request.contractNumber().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contract number is required"
            );
        }

        // CHECK TRAVEL ID
        if (request.travelId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Travel ID is required"
            );
        }

        // CHECK IF TRAVEL ALREADY HAS A CONTRACT
        if (contractRepository.existsByTravelId(request.travelId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This travel already has a contract"
            );
        }

        // CHECK IF CONTRACT NUMBER ALREADY EXISTS
        if (contractRepository.existsByContractNumber(
                request.contractNumber())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Contract number already exists"
            );
        }

        // CALL MS VOYAGE USING OPENFEIGN
        TravelResponse travel;

        try {
            travel = travelClient.getTravelById(request.travelId());
        } catch (Exception e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Travel not found or MS Voyage unavailable"
            );
        }

        // VALIDATE TRAVEL INFORMATION
        if (travel == null ||
                travel.id() == null ||
                travel.ownerSubject() == null || travel.ownerSubject().isBlank() ||
                travel.destination() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid travel information received"
            );
        }

        // VALIDATE TRAVEL DATES
        if (travel.departureDate() == null ||
                travel.returnDate() == null ||
                travel.departureDate().isAfter(travel.returnDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid travel dates"
            );
        }

        // CREATE CONTRACT WITH DATA FROM MS VOYAGE
        Contract contract = new Contract();

        contract.setContractNumber(request.contractNumber());

        // CLIENT ID IS RECOVERED FROM MS VOYAGE
        contract.setClientId(travel.clientId());
        contract.setOwnerSubject(travel.ownerSubject());

        contract.setTravelId(travel.id());

        contract.setDestination(
                travel.destination().country()
                        + " - "
                        + travel.destination().city()
        );

        contract.setStartDate(travel.departureDate());
        contract.setEndDate(travel.returnDate());

        contract.setPremium(BigDecimal.ZERO);
        contract.setStatus(ContractStatus.DRAFT);

        return contractRepository.save(contract);
    }

    // GET ALL CONTRACTS
    @Override
    @Transactional(readOnly = true)
    public List<Contract> getAllContracts() {
        return contractRepository.findAll();
    }

    // GET CONTRACTS OF THE CONNECTED CLIENT (ownerSubject = Keycloak "sub")
    @Override
    @Transactional(readOnly = true)
    public List<Contract> getContractsByOwner(String ownerSubject) {
        return contractRepository.findByOwnerSubject(ownerSubject);
    }

    // GET CONTRACT BY ID
    @Override
    @Transactional(readOnly = true)
    public Contract getContractById(Long id) {
        return contractRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Contract not found"
                ));
    }

    // UPDATE CONTRACT
    @Override
    public Contract updateContract(Long id, Contract updatedContract) {

        Contract existing = getContractById(id);

        // ONLY DRAFT CONTRACTS CAN BE UPDATED
        if (existing.getStatus() != ContractStatus.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only DRAFT contracts can be updated"
            );
        }

        // CHECK TRAVEL ID
        if (updatedContract.getTravelId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Travel ID is required"
            );
        }

        // CHECK IF THE NEW TRAVEL ALREADY HAS ANOTHER CONTRACT
        Long newTravelId = updatedContract.getTravelId();

        if (!newTravelId.equals(existing.getTravelId()) &&
                contractRepository.existsByTravelId(newTravelId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This travel already has a contract"
            );
        }

        // VERIFY TRAVEL USING OPENFEIGN
        TravelResponse travel;

        try {
            travel = travelClient.getTravelById(newTravelId);
        } catch (Exception e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Travel not found or MS Voyage unavailable"
            );
        }

        // VALIDATE TRAVEL INFORMATION
        if (travel == null ||
                travel.id() == null ||
                travel.ownerSubject() == null || travel.ownerSubject().isBlank() ||
                travel.destination() == null ||
                travel.departureDate() == null ||
                travel.returnDate() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid travel information received"
            );
        }

        // VALIDATE TRAVEL DATES
        if (travel.departureDate().isAfter(travel.returnDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid travel dates"
            );
        }

        // UPDATE CONTRACT WITH DATA FROM MS VOYAGE
        // CLIENT ID CANNOT BE CHANGED MANUALLY
        existing.setClientId(travel.clientId());
        existing.setOwnerSubject(travel.ownerSubject());

        existing.setTravelId(travel.id());

        existing.setDestination(
                travel.destination().country()
                        + " - "
                        + travel.destination().city()
        );

        existing.setStartDate(travel.departureDate());
        existing.setEndDate(travel.returnDate());

        return contractRepository.save(existing);
    }

    // DELETE CONTRACT
    @Override
    public void deleteContract(Long id) {

        Contract contract = getContractById(id);

        if (contract.getStatus() == ContractStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Active contracts cannot be deleted"
            );
        }

        contractRepository.delete(contract);
    }

    // FINALIZE CONTRACT : DRAFT -> ACTIVE
    @Override
    public Contract finalizeContract(Long id) {

        Contract contract = getContractById(id);

        // CHECK CONTRACT STATUS
        if (contract.getStatus() != ContractStatus.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only DRAFT contracts can be finalized"
            );
        }

        // CHECK THAT CONTRACT HAS AT LEAST ONE GUARANTEE
        List<ContractGuarantee> guarantees =
                contractGuaranteeRepository.findByContractId(id);

        if (guarantees.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contract must have at least one guarantee before finalization"
            );
        }

        // RECALCULATE TOTALS
        BigDecimal totalPremium = BigDecimal.ZERO;
        BigDecimal totalCoverageLimit = BigDecimal.ZERO;
        BigDecimal totalDeductible = BigDecimal.ZERO;

        for (ContractGuarantee cg : guarantees) {

            if (cg.getPremium() != null) {
                totalPremium = totalPremium.add(cg.getPremium());
            }

            if (cg.getCoverageLimit() != null) {
                totalCoverageLimit =
                        totalCoverageLimit.add(cg.getCoverageLimit());
            }

            if (cg.getDeductible() != null) {
                totalDeductible =
                        totalDeductible.add(cg.getDeductible());
            }
        }

        // UPDATE CONTRACT TOTALS
        contract.setPremium(totalPremium);
        contract.setCoverageLimit(totalCoverageLimit);
        contract.setDeductible(totalDeductible);

        // CHANGE STATUS TO ACTIVE
        contract.setStatus(ContractStatus.ACTIVE);

        // SAVE CONTRACT
        Contract savedContract = contractRepository.save(contract);

        // BUILD MESSAGE FOR MS AI
        ContractFinalizedMessage message = new ContractFinalizedMessage(
                savedContract.getId(),
                savedContract.getContractNumber(),
                savedContract.getClientId(),
                savedContract.getTravelId(),
                savedContract.getDestination(),
                savedContract.getStartDate(),
                savedContract.getEndDate(),
                savedContract.getPremium(),
                savedContract.getCoverageLimit(),
                savedContract.getDeductible(),
                savedContract.getStatus().name()
        );

        // PUBLISH EVENT TO RABBITMQ
        contractRabbitMQProducer.publishContract(message);

        return savedContract;
    }
}
