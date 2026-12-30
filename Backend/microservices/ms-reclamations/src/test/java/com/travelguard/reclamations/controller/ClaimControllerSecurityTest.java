package com.travelguard.reclamations.controller;

import com.travelguard.reclamations.config.SecurityConfig;
import com.travelguard.reclamations.model.Claim;
import com.travelguard.reclamations.security.ClaimAccess;
import com.travelguard.reclamations.service.ClaimService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Regles d'acces de l'API. Keycloak est simule : le "jeton" envoye est le nom de l'utilisateur. */
@WebMvcTest(ClaimController.class)
@Import({SecurityConfig.class, ClaimAccess.class})
class ClaimControllerSecurityTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ClaimService claimService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @BeforeEach
    void setUp() {
        user("lina", "CLIENT");
        user("omar", "CLIENT");
        user("gestionnaire", "GESTIONNAIRE");
        user("agent", "AGENT");
        user("admin", "ADMIN");
        when(jwtDecoder.decode("expire")).thenThrow(new BadJwtException("Jwt expired"));

        Claim claim = new Claim();
        claim.setId(1L);
        claim.setClientId("sub-lina");
        when(claimService.getById(1L)).thenReturn(claim);
        when(claimService.create(anyString(), any())).thenReturn(claim);
    }

    // Jeton au format Keycloak : sub + realm_access.roles
    private void user(String name, String role) {
        when(jwtDecoder.decode(name)).thenReturn(Jwt.withTokenValue(name).header("alg", "RS256")
                .subject("sub-" + name).claim("realm_access", Map.of("roles", List.of(role))).build());
    }

    private void expect(int status, String user, MockHttpServletRequestBuilder request) throws Exception {
        if (user != null) {
            request.header("Authorization", "Bearer " + user);
        }
        mvc.perform(request.contentType(MediaType.APPLICATION_JSON)).andExpect(status().is(status));
    }

    @Test
    void sansJetonOuJetonExpire_401() throws Exception {
        expect(401, null, get("/claims/1"));
        expect(401, "expire", get("/claims/1"));
    }

    @Test
    void endpointDeTest_public() throws Exception {
        expect(200, null, get("/claims/test"));
    }

    // 404 et non 401 : l'acces est permis, mais Actuator n'est pas charge dans ce test web
    @Test
    void metriquesPrometheus_publiques_maisPasLeResteDActuator() throws Exception {
        expect(404, null, get("/actuator/prometheus"));
        expect(401, null, get("/actuator/metrics"));
        expect(403, "lina", get("/actuator/metrics"));
    }

    @Test
    void declarer_seulementClient_etClientIdPrisDansLeJeton() throws Exception {
        expect(201, "lina", post("/claims").content("{\"clientId\":\"sub-omar\"}"));
        verify(claimService).create(eq("sub-lina"), any());
        expect(403, "gestionnaire", post("/claims").content("{}"));
        expect(403, "agent", post("/claims").content("{}"));
    }

    @Test
    void consulter_proprietaireOuPersonnel() throws Exception {
        for (String url : List.of("/claims/1", "/claims/1/documents", "/claims/1/history", "/claims/client/sub-lina")) {
            expect(200, "lina", get(url));
            expect(200, "gestionnaire", get(url));
            expect(200, "agent", get(url));
            expect(200, "admin", get(url));
            expect(403, "omar", get(url));
        }
    }

    @Test
    void listeComplete_interditeAuClient() throws Exception {
        expect(403, "lina", get("/claims"));
        expect(200, "agent", get("/claims"));
    }

    @Test
    void changerStatut_gestionnaireOuAdmin() throws Exception {
        String body = "{\"status\":\"APPROVED\"}";
        expect(403, "lina", put("/claims/1/status").content(body));
        expect(403, "agent", put("/claims/1/status").content(body));
        verify(claimService, never()).changeStatus(anyLong(), any(), any());
        expect(200, "gestionnaire", put("/claims/1/status").content(body));
        expect(200, "admin", put("/claims/1/status").content(body));
    }

    @Test
    void modifierSupprimerAjouter_proprietaireOuAdmin() throws Exception {
        expect(403, "omar", put("/claims/1").content("{}"));
        expect(403, "omar", post("/claims/1/documents").content("{}"));
        expect(403, "omar", delete("/claims/1"));
        expect(403, "gestionnaire", delete("/claims/1"));
        verify(claimService, never()).delete(anyLong());
        expect(200, "lina", put("/claims/1").content("{}"));
        expect(201, "lina", post("/claims/1/documents").content("{}"));
        expect(204, "lina", delete("/claims/1"));
        expect(204, "admin", delete("/claims/1"));
    }
}
