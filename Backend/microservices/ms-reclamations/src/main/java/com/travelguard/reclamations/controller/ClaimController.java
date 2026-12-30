package com.travelguard.reclamations.controller;

import com.travelguard.reclamations.model.Claim;
import com.travelguard.reclamations.model.ClaimDocument;
import com.travelguard.reclamations.model.ClaimHistory;
import com.travelguard.reclamations.model.ClaimStatus;
import com.travelguard.reclamations.security.ClaimAccess;
import com.travelguard.reclamations.service.ClaimService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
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
 *
 * Les @ApiResponse decrivent dans Swagger les codes renvoyes. Le code 401 vaut pour tous les endpoints.
 */
@Tag(name = "Reclamations", description = "Reclamations, justificatifs et historique")
@ApiResponse(responseCode = "401", description = "Jeton absent, expire ou invalide", content = @Content)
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
    @Operation(summary = "Tester l'acces a MS3 (sans jeton)")
    @ApiResponse(responseCode = "200", description = "MS3 repond")
    @GetMapping("/test")
    public String test() {
        System.out.println("Requete recue par l'instance : " + serverPort);
        return "SUCCESS : API Gateway -> MS Reclamation fonctionne ! "
                + "Instance utilisée : Port " + serverPort;
    }

    // ---------- Claims ----------

    /** Le client est l'utilisateur connecte (champ "sub" du jeton) : un clientId envoye dans le JSON est ignore. */
    @Operation(summary = "Declarer un sinistre (CLIENT)")
    @ApiResponse(responseCode = "201", description = "Reclamation creee, au statut SUBMITTED")
    @ApiResponse(responseCode = "400", description = "Champ obligatoire absent, montant <= 0 ou date dans le futur", content = @Content)
    @ApiResponse(responseCode = "403", description = "Role CLIENT requis, ou contrat / voyage d'un autre client", content = @Content)
    @ApiResponse(responseCode = "404", description = "Contrat ou voyage introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Contrat non actif, sinistre non couvert ou en dehors des dates du voyage", content = @Content)
    @ApiResponse(responseCode = "422", description = "Montant superieur au plafond de la garantie", content = @Content)
    @ApiResponse(responseCode = "503", description = "MS1 (assurance) ou MS2 (voyage) indisponible", content = @Content)
    @PreAuthorize("hasRole('CLIENT')")
    @PostMapping
    public ResponseEntity<Claim> create(@RequestBody Claim claim, @AuthenticationPrincipal Jwt jwt) {
        Claim created = claimService.create(jwt.getSubject(), claim);
        return ResponseEntity.created(URI.create("/api/claims/" + created.getId())).body(created);
    }

    @Operation(summary = "Lister toutes les reclamations (personnel)")
    @ApiResponse(responseCode = "200", description = "Liste des reclamations")
    @ApiResponse(responseCode = "400", description = "Statut inconnu dans le filtre", content = @Content)
    @ApiResponse(responseCode = "403", description = "Role GESTIONNAIRE, AGENT ou ADMIN requis", content = @Content)
    @PreAuthorize("hasAnyRole('GESTIONNAIRE', 'AGENT', 'ADMIN')")
    @GetMapping
    public List<Claim> getAll(@RequestParam(required = false) ClaimStatus status) {
        return claimService.getAll(status);
    }

    @Operation(summary = "Consulter une reclamation")
    @ApiResponse(responseCode = "200", description = "Reclamation trouvee")
    @ApiResponse(responseCode = "403", description = "Reclamation d'un autre client", content = @Content)
    @ApiResponse(responseCode = "404", description = "Reclamation introuvable", content = @Content)
    @GetMapping("/{id}")
    public Claim getById(@PathVariable Long id) {
        Claim claim = claimService.getById(id);
        access.checkRead(claim);
        return claim;
    }

    @Operation(summary = "Lister les reclamations d'un client")
    @ApiResponse(responseCode = "200", description = "Liste des reclamations du client")
    @ApiResponse(responseCode = "403", description = "Reclamations d'un autre client", content = @Content)
    @GetMapping("/client/{clientId}")
    public List<Claim> getByClient(@PathVariable String clientId) {
        access.checkClient(clientId);
        return claimService.getByClient(clientId);
    }

    @Operation(summary = "Modifier une reclamation (statut SUBMITTED seulement)")
    @ApiResponse(responseCode = "200", description = "Reclamation modifiee")
    @ApiResponse(responseCode = "400", description = "Montant <= 0 ou date dans le futur", content = @Content)
    @ApiResponse(responseCode = "403", description = "Reclamation d'un autre client, ou contrat / voyage d'un autre client", content = @Content)
    @ApiResponse(responseCode = "404", description = "Reclamation, contrat ou voyage introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Reclamation deja traitee, ou regle du contrat non respectee", content = @Content)
    @ApiResponse(responseCode = "422", description = "Montant superieur au plafond de la garantie", content = @Content)
    @ApiResponse(responseCode = "503", description = "MS1 (assurance) ou MS2 (voyage) indisponible", content = @Content)
    @PutMapping("/{id}")
    public Claim update(@PathVariable Long id, @RequestBody Claim claim) {
        access.checkWrite(claimService.getById(id));
        return claimService.update(id, claim);
    }

    /** Corps attendu : { "status": "APPROVED", "comment": "..." } */
    @Operation(summary = "Changer le statut (GESTIONNAIRE, ADMIN)")
    @ApiResponse(responseCode = "200", description = "Statut modifie")
    @ApiResponse(responseCode = "400", description = "Statut inconnu, ou commentaire absent pour un refus", content = @Content)
    @ApiResponse(responseCode = "403", description = "Role GESTIONNAIRE ou ADMIN requis", content = @Content)
    @ApiResponse(responseCode = "404", description = "Reclamation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Changement de statut interdit", content = @Content)
    @PreAuthorize("hasAnyRole('GESTIONNAIRE', 'ADMIN')")
    @PutMapping("/{id}/status")
    public Claim changeStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return claimService.changeStatus(id, body.get("status"), body.get("comment"));
    }

    @Operation(summary = "Supprimer une reclamation (statut SUBMITTED seulement)")
    @ApiResponse(responseCode = "204", description = "Reclamation supprimee", content = @Content)
    @ApiResponse(responseCode = "403", description = "Reclamation d'un autre client", content = @Content)
    @ApiResponse(responseCode = "404", description = "Reclamation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Reclamation deja traitee", content = @Content)
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        access.checkWrite(claimService.getById(id));
        claimService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ---------- Documents ----------

    @Operation(summary = "Ajouter un justificatif")
    @ApiResponse(responseCode = "201", description = "Justificatif ajoute")
    @ApiResponse(responseCode = "400", description = "Nom, type ou URL absent", content = @Content)
    @ApiResponse(responseCode = "403", description = "Reclamation d'un autre client", content = @Content)
    @ApiResponse(responseCode = "404", description = "Reclamation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Reclamation deja approuvee ou refusee", content = @Content)
    @PostMapping("/{id}/documents")
    public ResponseEntity<ClaimDocument> addDocument(@PathVariable Long id, @RequestBody ClaimDocument document) {
        access.checkWrite(claimService.getById(id));
        return ResponseEntity.status(201).body(claimService.addDocument(id, document));
    }

    @Operation(summary = "Lister les justificatifs")
    @ApiResponse(responseCode = "200", description = "Liste des justificatifs")
    @ApiResponse(responseCode = "403", description = "Reclamation d'un autre client", content = @Content)
    @ApiResponse(responseCode = "404", description = "Reclamation introuvable", content = @Content)
    @GetMapping("/{id}/documents")
    public List<ClaimDocument> getDocuments(@PathVariable Long id) {
        access.checkRead(claimService.getById(id));
        return claimService.getDocuments(id);
    }

    // ---------- History ----------

    @Operation(summary = "Consulter l'historique")
    @ApiResponse(responseCode = "200", description = "Historique, du plus ancien au plus recent")
    @ApiResponse(responseCode = "403", description = "Reclamation d'un autre client", content = @Content)
    @ApiResponse(responseCode = "404", description = "Reclamation introuvable", content = @Content)
    @GetMapping("/{id}/history")
    public List<ClaimHistory> getHistory(@PathVariable Long id) {
        access.checkRead(claimService.getById(id));
        return claimService.getHistory(id);
    }
}
