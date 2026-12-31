package com.esprit.msvoyage;

import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

import java.util.Collection;
import java.util.List;
import java.util.Map;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // API sans session ni cookie, protegee par jeton : pas de CSRF
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .cors(Customizer.withDefaults())
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers("/actuator/health/**").permitAll()
                        // Prometheus n'a pas de jeton : mesures techniques seulement, aucune donnee client
                        .requestMatchers("/actuator/prometheus").permitAll()
                        .requestMatchers("/actuator", "/actuator/**").hasRole("ADMIN")
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers("/voyage/test").permitAll()
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/destinations/**").authenticated()
                        .requestMatchers("/api/destinations/**").hasAnyRole("GESTIONNAIRE", "ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/travels").hasRole("CLIENT")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/travels/{id}").hasAnyRole("CLIENT", "AGENT", "GESTIONNAIRE", "ADMIN")
                        .requestMatchers("/api/travels/**").hasAnyRole("AGENT", "GESTIONNAIRE", "ADMIN")
                        .anyRequest().hasAnyRole("CLIENT", "AGENT", "GESTIONNAIRE", "ADMIN"))
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(keycloakConverter())));
        return http.build();
    }

    /** Roles du realm Keycloak (realm_access.roles : CLIENT...) -> autorites Spring (ROLE_CLIENT...). */
    private JwtAuthenticationConverter keycloakConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(SecurityConfig::realmRoles);
        return converter;
    }

    private static Collection<GrantedAuthority> realmRoles(Jwt jwt) {
        Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
        if (realmAccess == null || !(realmAccess.get("roles") instanceof Collection<?> roles)) {
            return List.of();
        }
        return roles.stream()
                .<GrantedAuthority>map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                .toList();
    }
}
