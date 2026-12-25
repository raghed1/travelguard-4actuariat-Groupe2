package com.esprit.msvoyage.config;


import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String TRAVEL_CREATED_QUEUE =
            "travelguard.travel.created";

    @Bean
    public Queue travelCreatedQueue() {
        return QueueBuilder
                .durable(TRAVEL_CREATED_QUEUE)
                .build();
    }
}