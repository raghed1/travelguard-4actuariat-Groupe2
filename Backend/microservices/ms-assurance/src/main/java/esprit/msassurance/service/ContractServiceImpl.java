
package esprit.msassurance.service;

import esprit.msassurance.client.TravelClient;
import esprit.msassurance.dto.ContractRequest;
import esprit.msassurance.dto.TravelResponse;
import esprit.msassurance.entity.Contract;
import esprit.msassurance.entity.ContractGuarantee;
import esprit.msassurance.entity.ContractStatus;
import esprit.msassurance.repository.ContractGuaranteeRepository;
import esprit.msassurance.repository.ContractRepository;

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

    // CREATE CONTRACT WITH OPENFEIGN
    @Override
    public Contract createContract(ContractRequest request) {

        if (request.contractNumber() == null ||
                request.contractNumber().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contract number is required"
            );
        }

        // CHECK IF TRAVEL ALREADY HAS A CONTRACT
        if (contractRepository.existsByTravelId(request.travelId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This travel already has a contract"
            );
        }

        if (contractRepository.existsByContractNumber(
                request.contractNumber())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Contract number already exists"
            );
        }

        if (request.clientId() == null ||
                request.travelId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Client ID and Travel ID are required"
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

        if (travel == null || travel.destination() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid travel information received"
            );
        }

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
        contract.setClientId(request.clientId());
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

        if (existing.getStatus() != ContractStatus.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only DRAFT contracts can be updated"
            );
        }

        if (updatedContract.getTravelId() == null ||
                updatedContract.getClientId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Client ID and Travel ID are required"
            );
        }

        // VERIFY TRAVEL USING OPENFEIGN
        TravelResponse travel;

        try {
            travel = travelClient.getTravelById(
                    updatedContract.getTravelId()
            );
        } catch (Exception e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Travel not found or MS Voyage unavailable"
            );
        }

        if (travel == null || travel.destination() == null ||
                travel.departureDate() == null ||
                travel.returnDate() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid travel information received"
            );
        }

        if (travel.departureDate().isAfter(travel.returnDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid travel dates"
            );
        }

        existing.setClientId(updatedContract.getClientId());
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

        // Check contract status
        if (contract.getStatus() != ContractStatus.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only DRAFT contracts can be finalized"
            );
        }

        // Check that contract has at least one guarantee
        List<ContractGuarantee> guarantees =
                contractGuaranteeRepository.findByContractId(id);

        if (guarantees.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contract must have at least one guarantee before finalization"
            );
        }

        // Recalculate total premium
        BigDecimal total = BigDecimal.ZERO;

        for (ContractGuarantee cg : guarantees) {
            if (cg.getPremium() != null) {
                total = total.add(cg.getPremium());
            }
        }

        contract.setPremium(total);

        // Activate contract
        contract.setStatus(ContractStatus.ACTIVE);

        return contractRepository.save(contract);
    }

}
