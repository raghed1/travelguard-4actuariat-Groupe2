package com.travelguard.reclamations.service;

import com.travelguard.reclamations.dto.ContractResponse;
import com.travelguard.reclamations.dto.ContractResponse.ContractGuarantee;
import com.travelguard.reclamations.dto.ContractResponse.Guarantee;
import com.travelguard.reclamations.dto.TravelResponse;
import com.travelguard.reclamations.feignClient.AssuranceClient;
import com.travelguard.reclamations.feignClient.VoyageClient;
import com.travelguard.reclamations.model.Claim;
import com.travelguard.reclamations.model.ClaimType;
import feign.FeignException;
import feign.Request;
import feign.codec.DecodeException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Regles de la communication synchrone, avec des clients Feign simules (pas besoin de MS1 / MS2). */
class ClaimVerificationServiceTest {

    private static final LocalDate TODAY = LocalDate.now();

    private AssuranceClient assuranceClient;
    private VoyageClient voyageClient;
    private ClaimVerificationService service;

    @BeforeEach
    void setUp() {
        assuranceClient = mock(AssuranceClient.class);
        voyageClient = mock(VoyageClient.class);
        service = new ClaimVerificationService(assuranceClient, voyageClient, true);
    }

    // Reclamation valide : client 7, contrat 12, voyage 3, 1500 demandes, sinistre il y a 5 jours
    private Claim claim() {
        Claim claim = new Claim();
        claim.setClientId("client-7");
        claim.setContractId(12L);
        claim.setTravelId(3L);
        claim.setClaimType(ClaimType.MEDICAL_EXPENSES);
        claim.setIncidentDate(TODAY.minusDays(5));
        claim.setRequestedAmount(1500.0);
        return claim;
    }

    private static ContractGuarantee guarantee(String coverageType, Double limit) {
        return new ContractGuarantee(limit, new Guarantee(coverageType));
    }

    private void contract(String status, Long travelId, ContractGuarantee... guarantees) {
        when(assuranceClient.getContract(12L))
                .thenReturn(new ContractResponse(12L, travelId, status, List.of(guarantees)));
    }

    private void travel(String clientId) {
        when(voyageClient.getTravel(3L)).thenReturn(new TravelResponse(3L, clientId,
                TODAY.minusDays(10), TODAY.minusDays(1), "COMPLETED"));
    }

    private static HttpStatus statusOf(Throwable e) {
        return HttpStatus.valueOf(((ResponseStatusException) e).getStatusCode().value());
    }

    private static Request request() {
        return Request.create(Request.HttpMethod.GET, "http://ms-assurance/api/contracts/12",
                Map.of(), null, StandardCharsets.UTF_8, null);
    }

    @Test
    void reclamationValide_passe() {
        contract("ACTIVE", 3L, guarantee("FRAIS_MEDICAUX", 3000.0));
        travel("client-7");
        assertThatCode(() -> service.verify(claim())).doesNotThrowAnyException();
    }

    @Test
    void contratIntrouvable_404() {
        when(assuranceClient.getContract(anyLong()))
                .thenThrow(new FeignException.NotFound("not found", request(), null, null));
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.NOT_FOUND))
                .hasMessageContaining("Contrat 12 introuvable");
    }

    @Test
    void contratDUnAutreClient_403() {
        when(assuranceClient.getContract(anyLong()))
                .thenThrow(new FeignException.Forbidden("forbidden", request(), null, null));
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("Contrat 12");
    }

    @Test
    void voyageRefuseParMs2_403() {
        contract("ACTIVE", 3L, guarantee("FRAIS_MEDICAUX", 3000.0));
        when(voyageClient.getTravel(3L))
                .thenThrow(new FeignException.Forbidden("forbidden", request(), null, null));
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("Voyage 3");
    }

    @Test
    void jetonRefuseParMs1_502() {
        when(assuranceClient.getContract(anyLong()))
                .thenThrow(new FeignException.Unauthorized("unauthorized", request(), null, null));
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.BAD_GATEWAY));
    }

    @Test
    void serviceAssuranceArrete_503() {
        when(assuranceClient.getContract(anyLong()))
                .thenThrow(new FeignException.ServiceUnavailable("no instance", request(), null, null));
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }

    @Test
    void reponseIllisible_502() {
        when(assuranceClient.getContract(anyLong()))
                .thenThrow(new DecodeException(200, "bad json", request()));
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.BAD_GATEWAY));
    }

    @Test
    void contratNonActif_409() {
        contract("DRAFT", 3L, guarantee("FRAIS_MEDICAUX", 3000.0));
        travel("client-7");
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void sinistreNonCouvert_409() {
        contract("ACTIVE", 3L, guarantee("ANNULATION", 3000.0));
        travel("client-7");
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void montantSuperieurAuPlafond_422() {
        contract("ACTIVE", 3L, guarantee("FRAIS_MEDICAUX", 1000.0), guarantee("ANNULATION", 9000.0));
        travel("client-7");
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT));
    }

    @Test
    void deuxGarantiesDuMemeType_plafondsAdditionnes() {
        contract("ACTIVE", 3L, guarantee("FRAIS_MEDICAUX", 1000.0), guarantee("FRAIS_MEDICAUX", 600.0));
        travel("client-7");
        assertThatCode(() -> service.verify(claim())).doesNotThrowAnyException();
    }

    @Test
    void contratDUnAutreVoyage_409() {
        contract("ACTIVE", 4L, guarantee("FRAIS_MEDICAUX", 3000.0));
        travel("client-7");
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT))
                .hasMessageContaining("n'est pas rattache au contrat 12");
    }

    @Test
    void voyageDUnAutreClient_409() {
        contract("ACTIVE", 3L, guarantee("FRAIS_MEDICAUX", 3000.0));
        travel("client-99");
        assertThatThrownBy(() -> service.verify(claim()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void sinistreHorsDatesDuVoyage_409() {
        contract("ACTIVE", 3L, guarantee("FRAIS_MEDICAUX", 3000.0));
        travel("client-7");
        Claim claim = claim();
        claim.setIncidentDate(TODAY.minusDays(20)); // avant le depart
        assertThatThrownBy(() -> service.verify(claim))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void annulationAvantLeDepart_passe() {
        contract("ACTIVE", 3L, guarantee("ANNULATION", 3000.0));
        travel("client-7");
        Claim claim = claim();
        claim.setClaimType(ClaimType.TRIP_CANCELLATION);
        claim.setIncidentDate(TODAY.minusDays(20)); // avant le depart
        assertThatCode(() -> service.verify(claim)).doesNotThrowAnyException();
    }

    @Test
    void annulationApresLeRetour_409() {
        contract("ACTIVE", 3L, guarantee("ANNULATION", 3000.0));
        travel("client-7");
        Claim claim = claim();
        claim.setClaimType(ClaimType.TRIP_CANCELLATION);
        claim.setIncidentDate(TODAY); // retour hier
        assertThatThrownBy(() -> service.verify(claim))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void typeSansGarantie_409_sansAppelDistant() {
        Claim claim = claim();
        claim.setClaimType(ClaimType.FLIGHT_DELAY);
        assertThatThrownBy(() -> service.verify(claim))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
        verify(assuranceClient, never()).getContract(anyLong());
    }

    @Test
    void dateDeSinistreAbsente_400() {
        Claim claim = claim();
        claim.setIncidentDate(null);
        assertThatThrownBy(() -> service.verify(claim))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void verificationDesactivee_aucunAppel() {
        service = new ClaimVerificationService(assuranceClient, voyageClient, false);
        assertThatCode(() -> service.verify(claim())).doesNotThrowAnyException();
        verify(assuranceClient, never()).getContract(anyLong());
    }
}
