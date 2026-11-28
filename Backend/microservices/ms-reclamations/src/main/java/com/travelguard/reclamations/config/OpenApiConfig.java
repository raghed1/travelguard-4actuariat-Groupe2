package com.travelguard.reclamations.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Titre, description et serveurs affiches dans Swagger UI.
 * Serveur 1 (par defaut) : passage par l'API Gateway (routage dynamique + Circuit Breaker).
 * Serveur 2 : appel direct de cette instance.
 */
@Configuration
public class OpenApiConfig {

    @Value("${gateway.url:http://localhost:8020}")
    private String gatewayUrl;

    @Value("${server.port}")
    private String serverPort;

    @Bean
    public OpenAPI reclamationsOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("TravelGuard - Microservice Reclamations")
                        .version("1.0.0")
                        .description("CRUD des reclamations (claims), documents et historique"))
                .servers(List.of(
                        new Server().url(gatewayUrl + "/api/reclamation").description("Via API Gateway"),
                        new Server().url("http://localhost:" + serverPort).description("Direct (instance " + serverPort + ")")));
    }
}
