package com.taskwell.task.kafka;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
public class TaskEventProducer {

    private static final Logger log = LoggerFactory.getLogger(TaskEventProducer.class);

    private static final String TOPIC = "notifications";

    private final KafkaTemplate<String, TaskNotificationEvent> kafkaTemplate;

    public TaskEventProducer(KafkaTemplate<String, TaskNotificationEvent> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void sendTaskCreated(TaskNotificationEvent event) {
        log.info("Publishing task.created to topic {}: {}", TOPIC, event);
        kafkaTemplate.send(TOPIC, event);
    }

    public void sendTaskUpdated(TaskNotificationEvent event) {
        log.info("Publishing task.updated to topic {}: {}", TOPIC, event);
        kafkaTemplate.send(TOPIC, event);
    }

    public void sendTaskDeleted(TaskNotificationEvent event) {
        log.info("Publishing task.deleted to topic {}: {}", TOPIC, event);
        kafkaTemplate.send(TOPIC, event);
    }
}
