package esprit.msassurance.controller;





import esprit.msassurance.entity.Guarantee;
import esprit.msassurance.service.GuaranteeService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/guarantees")
public class GuaranteeController {

    private final GuaranteeService guaranteeService;

    public GuaranteeController(GuaranteeService guaranteeService) {
        this.guaranteeService = guaranteeService;
    }

    // CREATE
    @PostMapping
    public ResponseEntity<Guarantee> createGuarantee(
            @RequestBody Guarantee guarantee) {

        Guarantee created = guaranteeService.createGuarantee(guarantee);

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // READ ALL
    @GetMapping
    public ResponseEntity<List<Guarantee>> getAllGuarantees() {

        return ResponseEntity.ok(guaranteeService.getAllGuarantees());
    }

    // READ BY ID
    @GetMapping("/{id}")
    public ResponseEntity<Guarantee> getGuaranteeById(
            @PathVariable Long id) {

        return ResponseEntity.ok(guaranteeService.getGuaranteeById(id));
    }

    // UPDATE
    @PutMapping("/{id}")
    public ResponseEntity<Guarantee> updateGuarantee(
            @PathVariable Long id,
            @RequestBody Guarantee guarantee) {

        return ResponseEntity.ok(
                guaranteeService.updateGuarantee(id, guarantee)
        );
    }

    // DELETE
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteGuarantee(
            @PathVariable Long id) {

        guaranteeService.deleteGuarantee(id);

        return ResponseEntity.noContent().build();
    }
}
