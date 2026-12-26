package com.travelguard.reclamations.service;

import com.travelguard.reclamations.dto.ContractResponse;
import com.travelguard.reclamations.dto.TravelResponse;
import com.travelguard.reclamations.feignClient.AssuranceClient;
import com.travelguard.reclamations.feignClient.VoyageClient;
import com.travelguard.reclamations.model.Claim;
import com.travelguard.reclamations.model.ClaimType;
import feign.FeignException;
import feign.codec.DecodeException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.function.Supplier;

/**
 * Communication synchrone de MS3 : avant d'enregistrer une reclamation, on verifie
 * le contrat aupres de ms-assurance (MS1) et le voyage aupres de voyage (MS2) avec OpenFeign.
 *
 * Regles metier :
 *  - contrat ou voyage introuvable                          -> 404 Not Found
 *  - date du sinistre absente ou dans le futur              -> 400 Bad Request
 *  - type de sinistre sans garantie, contrat non actif,
 *    sinistre non couvert, voyage d'un autre client ou non assure par ce contrat,
 *    sinistre en dehors des dates du voyage                 -> 409 Conflict
 *    (une annulation TRIP_CANCELLATION peut preceder le depart)
 *  - montant demande superieur au plafond de la garantie    -> 422 Unprocessable Entity
 *
 * Erreurs de la communication distante :
 *  - le service repond 404                    (FeignException.NotFound)  -> 404
 *  - la reponse JSON ne correspond pas au DTO (DecodeException)          -> 502 Bad Gateway
 *  - contrat ou voyage d'un autre client      (FeignException.Forbidden) -> 403 Forbidden
 *  - le service refuse le jeton               (FeignException.Unauthorized) -> 502 Bad Gateway
 *  - service arrete ou absent d'Eureka        (autres FeignException)    -> 503 Service Unavailable
 */
@Service
public class ClaimVerificationService {

    private static final Logger log = LoggerFactory.getLogger(ClaimVerificationService.class);

    private static final String MS_ASSURANCE = "ms-assurance";
    private static final String MS_VOYAGE = "voyage";

    private final AssuranceClient assuranceClient;
    private final VoyageClient voyageClient;
    private final boolean enabled;

    public ClaimVerificationService(AssuranceClient assuranceClient,
                                    VoyageClient voyageClient,
                                    @Value("${claims.remote-check.enabled:true}") boolean enabled) {
        this.assuranceClient = assuranceClient;
        this.voyageClient = voyageClient;
        this.enabled = enabled;
    }

    /** Leve une ResponseStatusException si la reclamation ne respecte pas une regle. */
    public void verify(Claim claim) {
        if (!enabled) {
            log.warn("Verification MS1 / MS2 desactivee (claims.remote-check.enabled=false)");
            return;
        }

        // Regle : la date du sinistre est necessaire pour la comparer aux dates du voyage
        LocalDate incidentDate = claim.getIncidentDate();
        if (incidentDate == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "incidentDate est obligatoire");
        }
        if (incidentDate.isAfter(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "incidentDate ne peut pas etre dans le futur");
        }

        // Regle : le type de sinistre doit correspondre a un type de garantie de MS1
        String coverageType = toCoverageType(claim.getClaimType());
        if (coverageType == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Aucune garantie ne couvre le type de sinistre " + claim.getClaimType());
        }

        // Appel synchrone 1 : MS1 renvoie le contrat avec ses garanties
        ContractResponse contract = call(MS_ASSURANCE, "Contrat " + claim.getContractId(),
                () -> assuranceClient.getContract(claim.getContractId()));

        // Appel synchrone 2 : MS2 renvoie le voyage
        TravelResponse travel = call(MS_VOYAGE, "Voyage " + claim.getTravelId(),
                () -> voyageClient.getTravel(claim.getTravelId()));

        checkContract(claim, contract, coverageType);
        checkTravel(claim, travel, incidentDate);
    }

    // ================= REGLES METIER =================

    private void checkContract(Claim claim, ContractResponse contract, String coverageType) {
        if (!contract.isActive()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Le contrat " + claim.getContractId() + " n'est pas actif");
        }
        // Le lien contrat / voyage est porte par le contrat : le voyage de MS2 ne connait pas son contrat
        if (!Objects.equals(contract.travelId(), claim.getTravelId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Le voyage " + claim.getTravelId() + " n'est pas rattache au contrat " + claim.getContractId());
        }
        List<ContractResponse.ContractGuarantee> guarantees = contract.guaranteesFor(coverageType);
        if (guarantees.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Le sinistre " + claim.getClaimType() + " n'est pas couvert par le contrat "
                            + claim.getContractId());
        }
        // Plusieurs garanties du meme type : leurs plafonds s'additionnent, comme dans le total calcule par MS1
        double limit = guarantees.stream()
                .map(ContractResponse.ContractGuarantee::coverageLimit)
                .filter(Objects::nonNull)
                .mapToDouble(Double::doubleValue)
                .sum();
        if (claim.getRequestedAmount() > limit) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT,
                    "Montant demande (" + claim.getRequestedAmount() + ") superieur au plafond de la garantie ("
                            + limit + ")");
        }
    }

    private void checkTravel(Claim claim, TravelResponse travel, LocalDate incidentDate) {
        if (!Objects.equals(travel.ownerSubject(), claim.getClientId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Le voyage " + claim.getTravelId() + " n'appartient pas au client " + claim.getClientId());
        }
        // Une annulation arrive normalement avant le depart : seule la date de retour est alors controlee
        boolean beforeDeparture = claim.getClaimType() != ClaimType.TRIP_CANCELLATION
                && travel.departureDate() != null && incidentDate.isBefore(travel.departureDate());
        boolean afterReturn = travel.returnDate() != null && incidentDate.isAfter(travel.returnDate());
        if (beforeDeparture || afterReturn) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Le sinistre du " + incidentDate + " est en dehors des dates du voyage ("
                            + travel.departureDate() + " -> " + travel.returnDate() + ")");
        }
    }

    /** Correspondance entre ClaimType (MS3) et CoverageType (MS1 : FRAIS_MEDICAUX, ANNULATION, PERTE_BAGAGES). */
    static String toCoverageType(ClaimType claimType) {
        if (claimType == null) {
            return null;
        }
        return switch (claimType) {
            case MEDICAL_EXPENSES -> "FRAIS_MEDICAUX";
            case TRIP_CANCELLATION -> "ANNULATION";
            case BAGGAGE_LOSS -> "PERTE_BAGAGES";
            case FLIGHT_DELAY, OTHER -> null; // pas de garantie correspondante dans MS1
        };
    }

    // ================= ERREURS DISTANTES =================

    /** Execute un appel Feign et traduit ses erreurs en codes HTTP pour le client de MS3. */
    private <T> T call(String service, String resource, Supplier<T> feignCall) {
        try {
            T response = feignCall.get();
            if (response == null) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Reponse vide de " + service + " pour " + resource);
            }
            return response;
        } catch (FeignException.NotFound e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    resource + " introuvable (" + service + ")");
        } catch (DecodeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Reponse illisible de " + service + " : " + e.getMessage());
        } catch (FeignException.Forbidden e) {
            // MS1 et MS2 ne montrent un contrat ou un voyage qu'a son proprietaire (ou au personnel)
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    resource + " : acces refuse par " + service + ", il appartient a un autre client");
        } catch (FeignException.Unauthorized e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    service + " a refuse le jeton de l'utilisateur");
        } catch (FeignException e) {
            log.error("Appel a {} en echec (status {}) : {}", service, e.status(), e.getMessage());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Microservice " + service + " indisponible");
        }
    }
}
