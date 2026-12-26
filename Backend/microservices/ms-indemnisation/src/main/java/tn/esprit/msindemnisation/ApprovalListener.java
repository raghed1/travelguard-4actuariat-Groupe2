package tn.esprit.msindemnisation;

import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.context.annotation.Bean;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
public class ApprovalListener {
    private static final String QUEUE = "indemnisation.claim-approved";
    private final Compensations records;
    private final ObjectMapper json;

    public ApprovalListener(Compensations records, ObjectMapper json) {
        this.records = records;
        this.json = json;
    }

    @Bean
    Declarables approvalBindings() {
        var events = new TopicExchange("travelguard.events");
        var dead = new Queue(QUEUE + ".dlq");
        var queue = QueueBuilder.durable(QUEUE).deadLetterExchange("")
                .deadLetterRoutingKey(dead.getName()).build();
        return new Declarables(events, dead, queue,
                BindingBuilder.bind(queue).to(events).with("claim.approved"));
    }

    record Approval(String type, Long claimId, String clientId, Long contractId, String claimType) {}

    @RabbitListener(queues = QUEUE)
    public void receive(Message message) {
        var event = json.readValue(message.getBody(), Approval.class);
        if (!"ClaimApproved".equals(event.type()) || event.claimId() == null ||
                event.clientId() == null || event.clientId().isBlank() ||
                event.contractId() == null || event.claimType() == null) {
            throw new IllegalArgumentException("Invalid ClaimApproved");
        }
        if (records.existsById(event.claimId())) return;
        var item = new Compensation();
        item.claimId = event.claimId();
        item.clientId = event.clientId();
        item.contractId = event.contractId();
        item.claimType = event.claimType();
        records.save(item);
    }
}
