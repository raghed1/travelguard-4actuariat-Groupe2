package com.travelguard.reclamations.producer;

import com.travelguard.reclamations.config.RabbitMQConfig;
import com.travelguard.reclamations.dto.ClaimEvent;
import com.travelguard.reclamations.model.Claim;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.connection.CorrelationData;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;

/**
 * Publie les evenements de MS3 dans RabbitMQ (exchange travelguard.events).
 *
 * MS3 n'attend jamais les consommateurs (MS4, MS5) : la publication est appelee APRES l'enregistrement
 * en MongoDB. Si RabbitMQ est arrete, la reclamation reste enregistree et la requete du client reussit ;
 * l'erreur est seulement journalisee (sauvegarde MongoDB et publication RabbitMQ ne sont pas atomiques).
 */
@Service
public class ClaimEventProducer {

    private static final Logger log = LoggerFactory.getLogger(ClaimEventProducer.class);

    private final RabbitTemplate rabbitTemplate;

    public ClaimEventProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;

        // Le broker confirme (ack) ou refuse (nack) chaque message (spring.rabbitmq.publisher-confirm-type)
        this.rabbitTemplate.setConfirmCallback((correlation, ack, cause) -> {
            String id = correlation != null ? correlation.getId() : "?";
            if (ack) {
                log.debug("Evenement {} confirme par RabbitMQ", id);
            } else {
                log.error("Evenement {} refuse par RabbitMQ : {}", id, cause);
            }
        });
        // Message route vers aucune queue (ex : MS4 ou MS5 n'a jamais demarre) (spring.rabbitmq.template.mandatory)
        this.rabbitTemplate.setReturnsCallback(returned -> log.warn(
                "Evenement non route (aucune queue liee a '{}') : {}",
                returned.getRoutingKey(), returned.getReplyText()));
    }

    /** Apres la creation : MS5 (IA) calcule le score de risque. */
    public void publishClaimCreated(Claim claim) {
        publish(RabbitMQConfig.CLAIM_CREATED_KEY, ClaimEvent.of(ClaimEvent.CLAIM_CREATED, claim));
    }

    /** Apres l'approbation : MS4 calcule l'indemnisation. */
    public void publishClaimApproved(Claim claim) {
        publish(RabbitMQConfig.CLAIM_APPROVED_KEY, ClaimEvent.of(ClaimEvent.CLAIM_APPROVED, claim));
    }

    private void publish(String routingKey, ClaimEvent event) {
        try {
            rabbitTemplate.convertAndSend(RabbitMQConfig.EVENTS_EXCHANGE, routingKey, event,
                    new CorrelationData(event.eventId()));
            log.info("Evenement {} publie ({}) pour la reclamation {}", event.type(), routingKey, event.claimId());
        } catch (AmqpException e) {
            log.error("RabbitMQ indisponible : evenement {} non publie pour la reclamation {} ({})",
                    event.type(), event.claimId(), e.getMessage());
        }
    }
}
