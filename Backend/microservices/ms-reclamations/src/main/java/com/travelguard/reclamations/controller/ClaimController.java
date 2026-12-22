package com.travelguard.reclamations.controller;

import com.travelguard.reclamations.model.Claim;
import com.travelguard.reclamations.model.ClaimDocument;
import com.travelguard.reclamations.model.ClaimHistory;
import com.travelguard.reclamations.model.ClaimStatus;
import com.travelguard.reclamations.security.ClaimAccess;
import com.travelguard.reclamations.service.ClaimService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;
import java.util.Map;

/**
 * Regles d'acces (roles du realm Keycloak) :
 *  - CLIENT                      : declare une reclamation, et gere seulement les siennes ;
 *  - GESTIONNAIRE, AGENT, ADMIN  : consultent toutes les reclamations ;
 *  - GESTIONNAIRE, ADMIN         : changent le statut (approuver, refuser).
 */
@RestController
@RequestMapping("/claims")
public class ClaimController {

    private final ClaimService claimService;
    private final ClaimAccess access;

    @Value("${server.port}")
    private String serverPort;

    public ClaimController(ClaimService claimService, ClaimAccess access) {
        this.claimService = claimService;
        this.access = access;
    }

    /** Test rapide Eureka / Gateway / Load Balancing : ne touche pas MongoDB. */
    @GetMapping("/test")
    public String test() {
        System.out.println("Requete recue par l'instance : " + serverPort);
        return "SUCCESS : API Gateway -> MS Reclamation fonctionne ! "
                + "Instance utilisée : Port " + serverPort;
    }

    // ---------- Claims ----------

    /** Le client est l'utilisateur connecte (champ "sub" du jeton) : un clientId envoye dans le JSON est ignore. */
    @PreAuthorize("hasRole('CLIENT')")
    @PostMapping
    public ResponseEntity<Claim> create(@RequestBody Claim claim, @AuthenticationPrincipal Jwt jwt) {
        Claim created = claimService.create(jwt.getSubject(), claim);
        return ResponseEntity.created(URI.create("/api/claims/" + created.getId())).body(created);
    }

    @PreAuthorize("hasAnyRole('GESTIONNAIRE', 'AGENT', 'ADMIN')")
    @GetMapping
    public List<Claim> getAll(@RequestParam(required = false) ClaimStatus status) {
        return claimService.getAll(status);
    }

    @GetMapping("/{id}")
    public Claim getById(@PathVariable Long id) {
        Claim claim = claimService.getById(id);
        access.checkRead(claim);
        return claim;
    }

    @GetMapping("/client/{clientId}")
    public List<Claim> getByClient(@PathVariable String clientId) {
        access.checkClient(clientId);
        return claimService.getByClient(clientId);
    }

    @PutMapping("/{id}")
    public Claim update(@PathVariable Long id, @RequestBody Claim claim) {
        access.checkWrite(claimService.getById(id));
        return claimService.update(id, claim);
    }

    /** Corps attendu : { "status": "APPROVED", "comment": "..." } */
    @PreAuthorize("hasAnyRole('GESTIONNAIRE', 'ADMIN')")
    @PutMapping("/{id}/status")
    public Claim changeStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return claimService.changeStatus(id, body.get("status"), body.get("comment"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        access.checkWrite(claimService.getById(id));
        claimService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ---------- Documents ----------

    @PostMapping("/{id}/documents")
    public ResponseEntity<ClaimDocument> addDocument(@PathVariable Long id, @RequestBody ClaimDocument document) {
        access.checkWrite(claimService.getById(id));
        return ResponseEntity.status(201).body(claimService.addDocument(id, document));
    }

    @GetMapping("/{id}/documents")
    public List<ClaimDocument> getDocuments(@PathVariable Long id) {
        access.checkRead(claimService.getById(id));
        return claimService.getDocuments(id);
    }

    // ---------- History ----------

    @GetMapping("/{id}/history")
    public List<ClaimHistory> getHistory(@PathVariable Long id) {
        access.checkRead(claimService.getById(id));
        return claimService.getHistory(id);
    }
}
