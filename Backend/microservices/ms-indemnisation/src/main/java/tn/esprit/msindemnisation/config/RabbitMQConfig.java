package tn.esprit.msindemnisation.config;

import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class .RabbitMQConfig {
    public static final String QUEUE = "indemnisation.claim-approved";

    @Bean
    Declarables approvalBindings() {
        var events = new TopicExchange("travelguard.events");
        var dead = new Queue(QUEUE + ".dlq");
        var queue = QueueBuilder.durable(QUEUE).deadLetterExchange("")
                .deadLetterRoutingKey(dead.getName()).build();
        return new Declarables(events, dead, queue,
                BindingBuilder.bind(queue).to(events).with("claim.approved"));
    }
}
