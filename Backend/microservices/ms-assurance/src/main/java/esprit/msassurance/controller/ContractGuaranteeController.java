package esprit.msassurance.controller;


import esprit.msassurance.entity.ContractGuarantee;
import esprit.msassurance.service.ContractGuaranteeService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/contracts")
public class ContractGuaranteeController {

    private final ContractGuaranteeService contractGuaranteeService;

    public ContractGuaranteeController(
            ContractGuaranteeService contractGuaranteeService) {
        this.contractGuaranteeService = contractGuaranteeService;
    }

    // ADD GUARANTEE TO CONTRACT
    @PostMapping("/{contractId}/guarantees/{guaranteeId}")
    public ResponseEntity<ContractGuarantee> addGuaranteeToContract(
            @PathVariable Long contractId,
            @PathVariable Long guaranteeId,
            @RequestBody ContractGuarantee contractGuarantee) {

        ContractGuarantee created =
                contractGuaranteeService.addGuaranteeToContract(
                        contractId,
                        guaranteeId,
                        contractGuarantee
                );

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // GET CONTRACT GUARANTEES
    @GetMapping("/{contractId}/guarantees")
    public ResponseEntity<List<ContractGuarantee>> getGuaranteesByContract(
            @PathVariable Long contractId) {

        return ResponseEntity.ok(
                contractGuaranteeService.getGuaranteesByContract(contractId)
        );
    }

    // GET ASSOCIATION BY ID
    @GetMapping("/contract-guarantees/{id}")
    public ResponseEntity<ContractGuarantee> getContractGuaranteeById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                contractGuaranteeService.getContractGuaranteeById(id)
        );
    }

    // UPDATE ASSOCIATION
    @PutMapping("/contract-guarantees/{id}")
    public ResponseEntity<ContractGuarantee> updateContractGuarantee(
            @PathVariable Long id,
            @RequestBody ContractGuarantee contractGuarantee) {

        return ResponseEntity.ok(
                contractGuaranteeService.updateContractGuarantee(
                        id,
                        contractGuarantee
                )
        );
    }

    // REMOVE GUARANTEE FROM CONTRACT
    @DeleteMapping("/contract-guarantees/{id}")
    public ResponseEntity<Void> removeGuaranteeFromContract(
            @PathVariable Long id) {

        contractGuaranteeService.removeGuaranteeFromContract(id);

        return ResponseEntity.noContent().build();
    }
}
