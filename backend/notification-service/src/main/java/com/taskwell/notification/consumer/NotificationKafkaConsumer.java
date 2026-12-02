package com.taskwell.notification.consumer;

import com.taskwell.notification.dto.NotificationEvent;
import com.taskwell.notification.service.NotificationService;
import com.taskwell.task.kafka.TaskNotificationEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class NotificationKafkaConsumer {

    private static final Logger log = LoggerFactory.getLogger(NotificationKafkaConsumer.class);

    private static final String TOPIC = "notifications";

    private final NotificationService notificationService;

    public NotificationKafkaConsumer(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @KafkaListener(topics = TOPIC)
    public void consume(TaskNotificationEvent event) {
        if (event == null) {
            log.warn("Received null notification event from topic {}; skipping", TOPIC);
            return;
        }
        log.info("Consumed notification event from topic {}: {}", TOPIC, event);
        NotificationEvent notificationEvent =
                new NotificationEvent(
                        event.entityType(),
                        event.entityId(),
                        event.title(),
                        event.message(),
                        event.url());
        notificationService.createFromEvent(notificationEvent);
    }
}
