package com.taskwell.task.kafka;

import com.taskwell.common.dto.NotificationCreateDTO;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class TaskEventProducer {

    private static final String TOPIC = "new_notifications";

    private final KafkaTemplate<String, NotificationCreateDTO> kafkaTemplate;

    public TaskEventProducer(KafkaTemplate<String, NotificationCreateDTO> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void sendTaskCreated(NotificationCreateDTO event) {
        log.info("Publishing task.created to topic {}: {}", TOPIC, event);

        kafkaTemplate.send(TOPIC, event);
    }

    public void sendTaskUpdated(NotificationCreateDTO event) {
        log.info("Publishing task.updated to topic {}: {}", TOPIC, event);

        kafkaTemplate.send(TOPIC, event);
    }

    public void sendTaskDeleted(NotificationCreateDTO event) {
        log.info("Publishing task.deleted to topic {}: {}", TOPIC, event);

        kafkaTemplate.send(TOPIC, event);
    }
}
