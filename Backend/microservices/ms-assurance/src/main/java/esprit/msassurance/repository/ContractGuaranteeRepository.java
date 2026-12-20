package esprit.msassurance.repository;



import esprit.msassurance.entity.ContractGuarantee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ContractGuaranteeRepository
        extends JpaRepository<ContractGuarantee, Long> {

    List<ContractGuarantee> findByContractId(Long contractId);

    List<ContractGuarantee> findByGuaranteeId(Long guaranteeId);

    boolean existsByContractIdAndGuaranteeId(
            Long contractId,
            Long guaranteeId
    );
}