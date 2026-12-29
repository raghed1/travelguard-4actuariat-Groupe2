package tn.esprit.msindemnisation.messaging;

import tn.esprit.msindemnisation.config.RabbitMQConfig;
import tn.esprit.msindemnisation.dto.Approval;
import tn.esprit.msindemnisation.service.CompensationService;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
public class ApprovalListener {
    private final CompensationService service;
    private final ObjectMapper json;

    public ApprovalListener(CompensationService service, ObjectMapper json) {
        this.service = service;
        this.json = json;
    }

    @RabbitListener(queues = RabbitMQConfig.QUEUE)
    public void receive(Message message) {
        service.registerApproval(json.readValue(message.getBody(), Approval.class));
    }
}
