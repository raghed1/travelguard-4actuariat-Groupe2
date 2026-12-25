
package esprit.msassurance.service;

import esprit.msassurance.dto.ContractFinalizedMessage;

import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;

import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ContractRabbitMQProducer {

    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;

    public void publishContract(ContractFinalizedMessage contract) {

        try {
            // Convertir le DTO en JSON
            String json = objectMapper.writeValueAsString(contract);

            // Configurer les propriétés du message
            MessageProperties properties = new MessageProperties();

            properties.setContentType(MessageProperties.CONTENT_TYPE_JSON);

            properties.setDeliveryMode(
                    MessageDeliveryMode.PERSISTENT
            );

            // Construire le message RabbitMQ
            Message message = new Message(
                    json.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                    properties
            );

            // Envoyer le message vers la queue
            rabbitTemplate.send(
                    "",
                    "travelguard.contract.finalized",
                    message
            );

            System.out.println(
                    "RabbitMQ : contrat " + contract.contractId()
                            + " envoyé à MS AI"
            );

        } catch (Exception e) {
            throw new RuntimeException(
                    "Erreur lors de l'envoi du contrat à RabbitMQ",
                    e
            );
        }
    }
}
