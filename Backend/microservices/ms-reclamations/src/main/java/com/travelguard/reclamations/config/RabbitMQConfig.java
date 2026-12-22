package com.travelguard.reclamations.config;

import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.ExchangeBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.boot.rabbitmq.autoconfigure.RabbitListenerRetrySettingsCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Communication asynchrone de MS3 avec RabbitMQ.
 *
 * Regles de conception (diapo "communication asynchrone") :
 *  - le producteur possede l'exchange : MS3 declare travelguard.events (topic, durable) ;
 *  - chaque consommateur possede sa queue : MS3 ne declare que SA queue (reclamation.claim-scored).
 *    Les queues ai.claim-created (MS5) et indemnisation.claim-approved (MS4) sont declarees par MS5 et MS4.
 *
 *   MS3 --claim.created---> travelguard.events --> ai.claim-created               --> MS5 (IA)
 *   MS3 --claim.approved--> travelguard.events --> indemnisation.claim-approved   --> MS4
 *   MS5 --claim.scored----> travelguard.events --> reclamation.claim-scored       --> MS3 (ce service)
 *
 * Un message rejete par MS3 part vers travelguard.events.dlx -> reclamation.claim-scored.dlq au lieu d'etre perdu.
 */
@Configuration
public class RabbitMQConfig {

    // Exchange partage par tous les microservices
    public static final String EVENTS_EXCHANGE = "travelguard.events";
    public static final String DEAD_LETTER_EXCHANGE = "travelguard.events.dlx";

    // Routing keys
    public static final String CLAIM_CREATED_KEY = "claim.created";
    public static final String CLAIM_APPROVED_KEY = "claim.approved";
    public static final String CLAIM_SCORED_KEY = "claim.scored";

    // Queue de MS3 (consommateur de claim.scored) et sa DLQ
    public static final String CLAIM_SCORED_QUEUE = "reclamation.claim-scored";
    public static final String CLAIM_SCORED_DLQ = "reclamation.claim-scored.dlq";

    // ================= EXCHANGES =================

    @Bean
    public TopicExchange eventsExchange() {
        return ExchangeBuilder.topicExchange(EVENTS_EXCHANGE).durable(true).build();
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return ExchangeBuilder.directExchange(DEAD_LETTER_EXCHANGE).durable(true).build();
    }

    // ================= QUEUE DE MS3 =================

    /** Queue durable : si MS3 est arrete, les scores de l'IA attendent ici. */
    @Bean
    public Queue claimScoredQueue() {
        return QueueBuilder.durable(CLAIM_SCORED_QUEUE)
                .deadLetterExchange(DEAD_LETTER_EXCHANGE)
                .deadLetterRoutingKey(CLAIM_SCORED_QUEUE)
                .build();
    }

    @Bean
    public Queue claimScoredDeadLetterQueue() {
        return QueueBuilder.durable(CLAIM_SCORED_DLQ).build();
    }

    /** travelguard.events --(claim.scored)--> reclamation.claim-scored */
    @Bean
    public Binding claimScoredBinding() {
        return BindingBuilder.bind(claimScoredQueue()).to(eventsExchange()).with(CLAIM_SCORED_KEY);
    }

    /** travelguard.events.dlx --(reclamation.claim-scored)--> reclamation.claim-scored.dlq */
    @Bean
    public Binding claimScoredDeadLetterBinding() {
        return BindingBuilder.bind(claimScoredDeadLetterQueue()).to(deadLetterExchange()).with(CLAIM_SCORED_QUEUE);
    }

    // ================= NOUVEAUX ESSAIS DU CONSUMER =================

    /**
     * Un message rejete volontairement (AmqpRejectAndDontRequeueException, ex : reclamation inconnue)
     * part directement dans la DLQ : inutile de le reessayer. Les autres erreurs sont reessayees.
     */
    @Bean
    public RabbitListenerRetrySettingsCustomizer noRetryForRejectedMessages() {
        return settings -> settings.setExceptionPredicate(error -> {
            for (Throwable t = error; t != null; t = t.getCause()) {
                if (t instanceof AmqpRejectAndDontRequeueException) {
                    return false;
                }
            }
            return true;
        });
    }

    // ================= FORMAT DES MESSAGES =================

    /**
     * Messages en JSON (et non en String comme dans l'atelier) : MS4 (Java) et MS5 (Python)
     * peuvent les lire. Utilise automatiquement par RabbitTemplate et @RabbitListener.
     */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
