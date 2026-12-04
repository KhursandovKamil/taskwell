package com.taskwell.notification.kafka;

import com.taskwell.common.dto.NotificationDTO;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class NotificationDTOProducer {

    private static final String TOPIC = "notifications";

    private final KafkaTemplate<String, NotificationDTO> kafkaTemplate;

    public NotificationDTOProducer(KafkaTemplate<String, NotificationDTO> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void sendNotification(NotificationDTO notification) {
        log.info("Publishing task.created to topic {}: {}", TOPIC, notification);

        kafkaTemplate.send(TOPIC, notification);
    }
}
