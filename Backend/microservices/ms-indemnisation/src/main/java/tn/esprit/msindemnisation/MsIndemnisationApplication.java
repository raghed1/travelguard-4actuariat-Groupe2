package tn.esprit.msindemnisation;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.*;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

@SpringBootApplication
@EnableDiscoveryClient
@org.springframework.cloud.openfeign.EnableFeignClients
@SecurityScheme(name = "keycloak", type = SecuritySchemeType.OAUTH2,
        flows = @OAuthFlows(authorizationCode = @OAuthFlow(
                authorizationUrl = "http://localhost:8180/realms/travelguard/protocol/openid-connect/auth",
                tokenUrl = "http://localhost:8180/realms/travelguard/protocol/openid-connect/token",
                scopes = @OAuthScope(name = "openid", description = "TravelGuard"))))
@OpenAPIDefinition(
        security = @SecurityRequirement(name = "keycloak", scopes = "openid"),
        info = @Info(
                title = "TravelGuard Indemnisation API",
                version = "1.0.0",
                description = "Configuration and API endpoints for the Indemnisation microservice"
        ),
        servers = {
                @Server(url = "http://localhost:8020/api/indemnisation",
                        description = "API Gateway"),
                @Server(url = "http://localhost:8086",
                        description = "Indemnisation instance 8086"),
                @Server(url = "http://localhost:8087",
                        description = "Indemnisation instance 8087")
        }
)
public class MsIndemnisationApplication {

    public static void main(String[] args) {
        SpringApplication.run(MsIndemnisationApplication.class, args);
    }
}
