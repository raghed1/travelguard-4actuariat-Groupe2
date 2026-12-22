package com.travelguard.reclamations.security;

import com.travelguard.reclamations.model.Claim;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Set;

/**
 * Controle du proprietaire : un client n'accede qu'a ses propres reclamations.
 * Appele par ClaimController et non par ClaimService, car ClaimService est aussi utilise
 * par le consommateur RabbitMQ, ou il n'y a pas d'utilisateur connecte.
 */
@Component
public class ClaimAccess {

    /** Personnel autorise a consulter toutes les reclamations. */
    private static final Set<String> STAFF = Set.of("ROLE_GESTIONNAIRE", "ROLE_AGENT", "ROLE_ADMIN");
    private static final Set<String> ADMIN = Set.of("ROLE_ADMIN");

    /** Consulter : le proprietaire ou le personnel. */
    public void checkRead(Claim claim) {
        checkClient(claim.getClientId());
    }

    /** Consulter les reclamations d'un client : ce client ou le personnel. */
    public void checkClient(String clientId) {
        check(clientId, STAFF);
    }

    /** Modifier, supprimer ou ajouter un justificatif : le proprietaire ou l'administrateur. */
    public void checkWrite(Claim claim) {
        check(claim.getClientId(), ADMIN);
    }

    private void check(String ownerId, Set<String> allowedRoles) {
        Authentication user = SecurityContextHolder.getContext().getAuthentication();
        // getName() = champ "sub" du jeton Keycloak
        boolean owner = user.getName().equals(ownerId);
        boolean allowed = user.getAuthorities().stream().anyMatch(a -> allowedRoles.contains(a.getAuthority()));
        if (!owner && !allowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette reclamation appartient a un autre client");
        }
    }
}
