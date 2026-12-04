package com.taskwell.notification.kafka;

import com.taskwell.common.dto.NotificationCreateDTO;
import com.taskwell.notification.service.NotificationService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class NotificationKafkaConsumer {

    private static final String TOPIC = "new_notifications";
    private final NotificationService notificationService;

    public NotificationKafkaConsumer(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @KafkaListener(topics = TOPIC)
    public void consume(@Payload(required = false) NotificationCreateDTO event) {
        if (event == null) {
            log.warn("Received null notification event from topic {}; skipping", TOPIC);
            return;
        }

        log.info("Consumed notification event from topic {}: {}", TOPIC, event);

        notificationService.createFromEvent(event);
    }
}
