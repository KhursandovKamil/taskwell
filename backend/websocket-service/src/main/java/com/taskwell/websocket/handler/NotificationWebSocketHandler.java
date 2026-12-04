package com.taskwell.websocket.handler;

import com.taskwell.common.dto.NotificationDTO;
import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@Slf4j
@Component
public class NotificationWebSocketHandler extends TextWebSocketHandler {

    private final ObjectMapper objectMapper;
    private final List<WebSocketSession> sessions = new CopyOnWriteArrayList<>();

    public NotificationWebSocketHandler(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessions.add(session);
        log.info("WebSocket session connected: {}", session.getId());
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessions.remove(session);
        log.info("WebSocket session closed: {} (status={})", session.getId(), status);
    }

    public void broadcast(NotificationDTO event) {
        if (sessions.isEmpty()) {
            log.info("broadcase: sessions.isEmpty()");
            return;
        }

        String payload = serialize(event);

        if (payload == null) {
            log.info("broadcase: payload is null");
            return;
        }

        log.info("broadcase: payload", payload);

        TextMessage message = new TextMessage(payload);

        for (WebSocketSession session : sessions) {
            if (session.isOpen()) {
                send(session, message);
            }
        }
    }

    private String serialize(NotificationDTO event) {
        try {
            log.info("serialize: event", event);

            return objectMapper.writeValueAsString(event);
        } catch (JacksonException e) {
            log.error("Failed to serialize notification event: {}", event, e);
            return null;
        }
    }

    private void send(WebSocketSession session, TextMessage message) {
        try {
            log.info("send: message", message);

            session.sendMessage(message);
        } catch (IOException e) {
            log.warn("Failed to send notification to session {}", session.getId(), e);
        }
    }
}
