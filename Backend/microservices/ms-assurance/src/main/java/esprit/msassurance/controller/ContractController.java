package esprit.msassurance.controller;


import esprit.msassurance.dto.ContractRequest;
import esprit.msassurance.entity.Contract;
import esprit.msassurance.service.ContractService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/contracts")
public class ContractController {

    private final ContractService contractService;

    public ContractController(ContractService contractService) {
        this.contractService = contractService;
    }

    // CREATE
    @PostMapping
    public Contract createContract(
            @RequestBody ContractRequest request) {
        return contractService.createContract(request);
    }

    // READ ALL
    @GetMapping
    public ResponseEntity<List<Contract>> getAllContracts() {

        return ResponseEntity.ok(contractService.getAllContracts());
    }

    // READ MINE : contracts of the connected client
    @GetMapping("/mine")
    public ResponseEntity<List<Contract>> getMyContracts(
            @org.springframework.security.core.annotation.AuthenticationPrincipal
            org.springframework.security.oauth2.jwt.Jwt jwt) {

        return ResponseEntity.ok(contractService.getContractsByOwner(jwt.getSubject()));
    }

    // READ BY ID
    @GetMapping("/{id}")
    @org.springframework.security.access.prepost.PostAuthorize(
            "hasAnyRole('AGENT','GESTIONNAIRE','ADMIN') or returnObject.body.ownerSubject == authentication.name")
    public ResponseEntity<Contract> getContractById(
            @PathVariable Long id) {

        return ResponseEntity.ok(contractService.getContractById(id));
    }

    // UPDATE
    @PutMapping("/{id}")
    public ResponseEntity<Contract> updateContract(
            @PathVariable Long id,
            @RequestBody Contract contract) {

        return ResponseEntity.ok(
                contractService.updateContract(id, contract)
        );
    }

    // DELETE
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteContract(
            @PathVariable Long id) {

        contractService.deleteContract(id);

        return ResponseEntity.noContent().build();
    }


    // FINALIZE CONTRACT
    @PutMapping("/{id}/finalize")
    public Contract finalizeContract(@PathVariable Long id) {
        return contractService.finalizeContract(id);
    }
}
