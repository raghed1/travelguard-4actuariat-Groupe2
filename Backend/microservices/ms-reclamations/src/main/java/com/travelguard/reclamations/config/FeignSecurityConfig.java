package com.travelguard.reclamations.config;

import feign.RequestInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Recopie le jeton de la requete entrante sur chaque appel Feign : MS1 et MS2 voient le meme utilisateur.
 * Sans requete HTTP en cours (consommateur RabbitMQ), il n'y a pas de jeton a recopier.
 */
@Configuration
public class FeignSecurityConfig {

    @Bean
    public RequestInterceptor bearerRelay() {
        return template -> {
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
                String authorization = attributes.getRequest().getHeader(HttpHeaders.AUTHORIZATION);
                if (authorization != null) {
                    template.header(HttpHeaders.AUTHORIZATION, authorization);
                }
            }
        };
    }
}
