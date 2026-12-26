package com.travelguard.reclamations;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/** Demarre toute l'application, sans avoir besoin de MongoDB, RabbitMQ, Eureka, Keycloak ni du Config Server. */
@SpringBootTest(properties = {
        "spring.data.mongodb.auto-index-creation=false",       // sinon connexion a MongoDB au demarrage
        "spring.rabbitmq.listener.simple.auto-startup=false"   // sinon les tests liraient les vrais messages
})
class ReclamationsApplicationTests {

    @Test
    void contextLoads() {
    }

}
