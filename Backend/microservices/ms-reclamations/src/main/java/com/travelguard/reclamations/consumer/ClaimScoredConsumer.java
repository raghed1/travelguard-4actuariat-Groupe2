package com.travelguard.reclamations.consumer;

import com.travelguard.reclamations.config.RabbitMQConfig;
import com.travelguard.reclamations.dto.ClaimScoredEvent;
import com.travelguard.reclamations.service.ClaimService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Ecoute la queue reclamation.claim-scored : MS5 (IA) y depose le score de risque d'une reclamation.
 *
 * - Message traite      -> acquitte (ack), il disparait de la queue.
 * - Reclamation inconnue -> rejete tout de suite vers la DLQ (inutile de reessayer).
 * - Autre erreur        -> 3 essais au total (spring.rabbitmq.listener.simple.retry), puis DLQ.
 */
@Service
public class ClaimScoredConsumer {

    private static final Logger log = LoggerFactory.getLogger(ClaimScoredConsumer.class);

    private final ClaimService claimService;

    public ClaimScoredConsumer(ClaimService claimService) {
        this.claimService = claimService;
    }

    @RabbitListener(queues = RabbitMQConfig.CLAIM_SCORED_QUEUE)
    public void onClaimScored(ClaimScoredEvent event) {
        log.info("Score de risque recu (event {}) : reclamation {} -> {} ({})",
                event.eventId(), event.claimId(), event.riskScore(), event.riskLevel());

        if (event.claimId() == null || event.riskScore() == null) {
            throw new AmqpRejectAndDontRequeueException("Evenement claim.scored incomplet : " + event);
        }
        try {
            claimService.updateRiskScore(event.claimId(), event.riskScore(), event.riskLevel());
        } catch (ResponseStatusException e) {
            if (e.getStatusCode().value() == HttpStatus.NOT_FOUND.value()) {
                throw new AmqpRejectAndDontRequeueException("Reclamation " + event.claimId() + " inconnue", e);
            }
            throw e;
        }
    }
}
