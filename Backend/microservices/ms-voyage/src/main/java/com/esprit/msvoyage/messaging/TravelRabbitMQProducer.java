
package com.esprit.msvoyage.messaging;

import com.esprit.msvoyage.config.RabbitMQConfig;
import com.esprit.msvoyage.dto.TravelCreatedEvent;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;

@Service
public class TravelRabbitMQProducer {

    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;

    public TravelRabbitMQProducer(
            RabbitTemplate rabbitTemplate,
            ObjectMapper objectMapper) {

        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
    }

    public void publishTravelCreated(TravelCreatedEvent event) {

        try {
            String jsonMessage = objectMapper.writeValueAsString(event);

            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.TRAVEL_CREATED_QUEUE,
                    jsonMessage
            );

            System.out.println(
                    "RabbitMQ : voyage " + event.getTravelId()
                            + " envoyé à MS AI"
            );

        } catch (JsonProcessingException e) {
            throw new RuntimeException(
                    "Erreur de sérialisation du voyage en JSON", e
            );
        }
    }
}