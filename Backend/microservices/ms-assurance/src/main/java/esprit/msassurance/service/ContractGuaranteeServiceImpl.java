package esprit.msassurance.service;

import esprit.msassurance.entity.Contract;
import esprit.msassurance.entity.ContractGuarantee;
import esprit.msassurance.entity.ContractStatus;
import esprit.msassurance.entity.Guarantee;
import esprit.msassurance.repository.ContractGuaranteeRepository;
import esprit.msassurance.repository.ContractRepository;
import esprit.msassurance.repository.GuaranteeRepository;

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
public class ContractGuaranteeServiceImpl
        implements ContractGuaranteeService {

    private final ContractGuaranteeRepository contractGuaranteeRepository;
    private final ContractRepository contractRepository;
    private final GuaranteeRepository guaranteeRepository;

    // ADD GUARANTEE TO CONTRACT
    @Override
    public ContractGuarantee addGuaranteeToContract(
            Long contractId,
            Long guaranteeId,
            ContractGuarantee contractGuarantee) {

        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Contract not found"
                ));

        Guarantee guarantee = guaranteeRepository.findById(guaranteeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Guarantee not found"
                ));

        // Only DRAFT contracts can receive guarantees
        if (contract.getStatus() != ContractStatus.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Guarantees can only be added to DRAFT contracts"
            );
        }

        // Prevent duplicate guarantees
        if (contractGuaranteeRepository
                .existsByContractIdAndGuaranteeId(contractId, guaranteeId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Guarantee already associated with this contract"
            );
        }

        // Validate values defined in the guarantee catalog
        validateGuarantee(guarantee);

        // Associate contract and guarantee
        contractGuarantee.setContract(contract);
        contractGuarantee.setGuarantee(guarantee);

        // Copy catalog values automatically
        contractGuarantee.setPremium(guarantee.getBasePremium());
        contractGuarantee.setCoverageLimit(guarantee.getCoverageLimit());
        contractGuarantee.setDeductible(guarantee.getDeductible());

        // Save association
        ContractGuarantee saved =
                contractGuaranteeRepository.save(contractGuarantee);

        // Recalculate all contract totals
        calculateContractTotals(contract);

        return saved;
    }

    // GET GUARANTEES BY CONTRACT
    @Override
    @Transactional(readOnly = true)
    public List<ContractGuarantee> getGuaranteesByContract(Long contractId) {

        if (!contractRepository.existsById(contractId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Contract not found"
            );
        }

        return contractGuaranteeRepository.findByContractId(contractId);
    }

    // GET CONTRACT GUARANTEE BY ID
    @Override
    @Transactional(readOnly = true)
    public ContractGuarantee getContractGuaranteeById(Long id) {

        return contractGuaranteeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Contract guarantee not found"
                ));
    }

    // UPDATE CONTRACT GUARANTEE
    @Override
    public ContractGuarantee updateContractGuarantee(
            Long id,
            ContractGuarantee updated) {

        ContractGuarantee existing = getContractGuaranteeById(id);

        Contract contract = existing.getContract();

        if (contract.getStatus() != ContractStatus.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only DRAFT contracts can be modified"
            );
        }

        Guarantee guarantee = existing.getGuarantee();

        // Values always come from the catalog, not the request body
        validateGuarantee(guarantee);

        existing.setPremium(guarantee.getBasePremium());
        existing.setCoverageLimit(guarantee.getCoverageLimit());
        existing.setDeductible(guarantee.getDeductible());

        ContractGuarantee saved =
                contractGuaranteeRepository.save(existing);

        calculateContractTotals(contract);

        return saved;
    }

    // REMOVE GUARANTEE FROM CONTRACT
    @Override
    public void removeGuaranteeFromContract(Long id) {

        ContractGuarantee existing = getContractGuaranteeById(id);

        Contract contract = existing.getContract();

        if (contract.getStatus() != ContractStatus.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Guarantees can only be removed from DRAFT contracts"
            );
        }

        contractGuaranteeRepository.delete(existing);

        // Recalculate totals after deletion
        calculateContractTotals(contract);
    }

    // CALCULATE TOTAL CONTRACT PREMIUM, COVERAGE AND DEDUCTIBLE
    private void calculateContractTotals(Contract contract) {

        List<ContractGuarantee> guarantees =
                contractGuaranteeRepository.findByContractId(contract.getId());

        BigDecimal totalPremium = BigDecimal.ZERO;
        BigDecimal totalCoverageLimit = BigDecimal.ZERO;
        BigDecimal totalDeductible = BigDecimal.ZERO;

        for (ContractGuarantee cg : guarantees) {

            totalPremium = totalPremium.add(cg.getPremium());
            totalCoverageLimit = totalCoverageLimit.add(cg.getCoverageLimit());
            totalDeductible = totalDeductible.add(cg.getDeductible());
        }

        contract.setPremium(totalPremium);
        contract.setCoverageLimit(totalCoverageLimit);
        contract.setDeductible(totalDeductible);

        contractRepository.save(contract);
    }

    // VALIDATE GUARANTEE CATALOG VALUES
    private void validateGuarantee(Guarantee guarantee) {

        if (guarantee.getBasePremium() == null
                || guarantee.getCoverageLimit() == null
                || guarantee.getDeductible() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Guarantee pricing values cannot be null"
            );
        }

        if (guarantee.getBasePremium().compareTo(BigDecimal.ZERO) < 0
                || guarantee.getCoverageLimit().compareTo(BigDecimal.ZERO) < 0
                || guarantee.getDeductible().compareTo(BigDecimal.ZERO) < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Guarantee pricing values must be positive or zero"
            );
        }

        // Coverage limit must be greater than guarantee premium
        if (guarantee.getCoverageLimit()
                .compareTo(guarantee.getBasePremium()) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Coverage limit must be greater than guarantee premium"
            );
        }

        // Deductible cannot exceed coverage limit
        if (guarantee.getDeductible()
                .compareTo(guarantee.getCoverageLimit()) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Deductible cannot exceed coverage limit"
            );
        }
    }
}