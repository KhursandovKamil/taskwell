package com.taskwell.task.kafka;

import com.taskwell.common.dto.NotificationEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class TaskEventProducer {

    private static final String TOPIC = "notifications";

    private final KafkaTemplate<String, NotificationEvent> kafkaTemplate;

    public TaskEventProducer(KafkaTemplate<String, NotificationEvent> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void sendTaskCreated(NotificationEvent event) {
        log.info("Publishing task.created to topic {}: {}", TOPIC, event);

        kafkaTemplate.send(TOPIC, event);
    }

    public void sendTaskUpdated(NotificationEvent event) {
        log.info("Publishing task.updated to topic {}: {}", TOPIC, event);

        kafkaTemplate.send(TOPIC, event);
    }

    public void sendTaskDeleted(NotificationEvent event) {
        log.info("Publishing task.deleted to topic {}: {}", TOPIC, event);

        kafkaTemplate.send(TOPIC, event);
    }
}
