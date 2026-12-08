package com.taskwell.websocket.handler;

import com.taskwell.common.dto.NotificationDTO;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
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

  private static final String ACCOUNT_ID_ATTRIBUTE = "account_id";
  private static final String UNAUTHENTICATED_ACCOUNT = "unauthenticated";

  private final ObjectMapper objectMapper;
  private final Map<String, List<WebSocketSession>> sessionsByAccount = new ConcurrentHashMap<>();

  public NotificationWebSocketHandler(ObjectMapper objectMapper) {
    this.objectMapper = objectMapper;
  }

  @Override
  public void afterConnectionEstablished(WebSocketSession session) {
    Map<String, Object> attributes = session.getAttributes();
    String accountId = attributes != null ? (String) attributes.get(ACCOUNT_ID_ATTRIBUTE) : null;
    String bucket = accountId != null ? accountId : UNAUTHENTICATED_ACCOUNT;
    sessionsByAccount.computeIfAbsent(bucket, key -> new CopyOnWriteArrayList<>()).add(session);
    log.info("WebSocket session connected: {} (account={})", session.getId(), accountId);
  }

  @Override
  public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
    sessionsByAccount.values().forEach(sessions -> sessions.remove(session));
    log.info("WebSocket session closed: {} (status={})", session.getId(), status);
  }

  public void broadcast(NotificationDTO event) {
    if (sessionsByAccount.isEmpty()) {
      log.info("broadcase: sessions.isEmpty()");
      return;
    }

    String payload = serialize(event);

    if (payload == null) {
      log.info("broadcase: payload is null");
      return;
    }

    TextMessage message = new TextMessage(payload);

    for (List<WebSocketSession> sessions : sessionsByAccount.values()) {
      for (WebSocketSession session : sessions) {
        if (session.isOpen()) {
          send(session, message);
        }
      }
    }
  }

  /**
   * Delivers a push notification only to WebSocket sessions of the given account. Sessions of any
   * other account never receive the message, so cross-account push is impossible. A {@code null}
   * account id results in no delivery.
   */
  public void broadcastToAccount(NotificationDTO event, String accountId) {
    if (accountId == null) {
      log.info("broadcastToAccount: no account id; skipping delivery");
      return;
    }

    List<WebSocketSession> sessions = sessionsByAccount.get(accountId);
    if (sessions == null || sessions.isEmpty()) {
      log.info("broadcastToAccount: no sessions for account {}", accountId);
      return;
    }

    String payload = serialize(event);

    if (payload == null) {
      log.info("broadcastToAccount: payload is null");
      return;
    }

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
