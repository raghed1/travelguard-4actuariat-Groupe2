package esprit.msassurance.service;


import esprit.msassurance.entity.ContractGuarantee;

import java.util.List;

public interface ContractGuaranteeService {

    ContractGuarantee addGuaranteeToContract(
            Long contractId,
            Long guaranteeId,
            ContractGuarantee contractGuarantee
    );

    List<ContractGuarantee> getGuaranteesByContract(Long contractId);

    ContractGuarantee getContractGuaranteeById(Long id);

    ContractGuarantee updateContractGuarantee(
            Long id,
            ContractGuarantee updated
    );

    void removeGuaranteeFromContract(Long id);
}