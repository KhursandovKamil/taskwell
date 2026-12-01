package com.taskwell.notification.consumer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.taskwell.notification.dto.NotificationEvent;
import com.taskwell.notification.service.NotificationService;

@Component
public class NotificationKafkaConsumer {

    private static final Logger log = LoggerFactory.getLogger(NotificationKafkaConsumer.class);

    private static final String TOPIC = "notifications";

    private final NotificationService notificationService;

    public NotificationKafkaConsumer(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @KafkaListener(topics = TOPIC)
    public void consume(NotificationEvent event) {
        log.info("Consumed notification event from topic {}: {}", TOPIC, event);
        notificationService.createFromEvent(event);
    }
}
