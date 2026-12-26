package esprit.msassurance.service;


import esprit.msassurance.dto.ContractRequest;
import esprit.msassurance.entity.Contract;

import java.util.List;

public interface ContractService {

    Contract createContract(ContractRequest request);

    List<Contract> getAllContracts();

    List<Contract> getContractsByOwner(String ownerSubject);

    Contract getContractById(Long id);

    Contract updateContract(Long id, Contract contract);

    void deleteContract(Long id);

    Contract finalizeContract(Long id);
}
