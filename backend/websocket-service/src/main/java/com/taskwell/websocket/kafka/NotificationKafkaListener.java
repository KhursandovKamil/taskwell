package com.taskwell.websocket.kafka;

import com.taskwell.common.dto.NotificationDTO;
import com.taskwell.websocket.handler.NotificationWebSocketHandler;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class NotificationKafkaListener {

    private static final String TOPIC = "notifications";
    private final NotificationWebSocketHandler webSocketHandler;

    public NotificationKafkaListener(NotificationWebSocketHandler webSocketHandler) {
        this.webSocketHandler = webSocketHandler;
    }

    @KafkaListener(topics = TOPIC)
    public void consume(@Payload(required = false) NotificationDTO event) {
        if (event == null) {
            log.warn("Received null notification event from topic {}; skipping", TOPIC);
            return;
        }

        log.info("Consumed notification event from topic {}: {}", TOPIC, event);
        webSocketHandler.broadcast(event);
    }
}
