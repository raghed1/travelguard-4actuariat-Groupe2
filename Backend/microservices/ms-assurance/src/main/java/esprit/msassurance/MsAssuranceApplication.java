package esprit.msassurance;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.*;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.cloud.openfeign.EnableFeignClients;

@EnableFeignClients
@EnableDiscoveryClient
@SpringBootApplication


@SecurityScheme(name = "keycloak", type = SecuritySchemeType.OAUTH2,
        flows = @OAuthFlows(authorizationCode = @OAuthFlow(
                authorizationUrl = "http://localhost:8180/realms/travelguard/protocol/openid-connect/auth",
                tokenUrl = "http://localhost:8180/realms/travelguard/protocol/openid-connect/token",
                scopes = @OAuthScope(name = "openid", description = "TravelGuard"))))
@OpenAPIDefinition(
        security = @SecurityRequirement(name = "keycloak", scopes = "openid"),
        servers = {
                @Server(url = "http://localhost:8020/api/assurance",
                        description = "API Gateway - Load Balancer"),

                @Server(url = "http://localhost:8081",
                        description = "MS Assurance - Instance 8081"),

                @Server(url = "http://localhost:8022",
                        description = "MS Assurance - Instance 8022")
        }
)

public class MsAssuranceApplication {

    public static void main(String[] args) {
        SpringApplication.run(MsAssuranceApplication.class, args);
    }

}
