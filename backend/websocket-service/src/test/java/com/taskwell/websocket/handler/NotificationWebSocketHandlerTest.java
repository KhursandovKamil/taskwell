package com.taskwell.websocket.handler;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentCaptor.forClass;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskwell.common.dto.NotificationDTO;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.ObjectMapper;

class NotificationWebSocketHandlerTest {

  @Test
  void onConnectSendsNothingHistorical() throws Exception {
    NotificationWebSocketHandler handler = new NotificationWebSocketHandler(new ObjectMapper());
    WebSocketSession session = openSession();

    handler.afterConnectionEstablished(session);

    verify(session, never()).sendMessage(any());
  }

  @Test
  void closedSessionReceivesNoFurtherBroadcasts() throws Exception {
    NotificationWebSocketHandler handler = new NotificationWebSocketHandler(new ObjectMapper());
    WebSocketSession session = openSession();
    handler.afterConnectionEstablished(session);
    handler.afterConnectionClosed(session, CloseStatus.NORMAL);

    handler.broadcast(new NotificationDTO(1L, "task", 1L, "updated", false, null, null));

    verify(session, never()).sendMessage(any());
  }

  @Test
  void broadcastDeliversToEachConnectedSessionExactlyOnce() throws Exception {
    NotificationWebSocketHandler handler = new NotificationWebSocketHandler(new ObjectMapper());
    WebSocketSession session1 = openSession();
    WebSocketSession session2 = openSession();
    handler.afterConnectionEstablished(session1);
    handler.afterConnectionEstablished(session2);

    NotificationDTO event = new NotificationDTO(7L, "task", 7L, "deleted", false, null, null);
    String expectedPayload = jsonOf(event);

    handler.broadcast(event);

    verify(session1, times(1)).sendMessage(any(TextMessage.class));
    verify(session2, times(1)).sendMessage(any(TextMessage.class));

    ArgumentCaptor<TextMessage> captor1 = forClass(TextMessage.class);
    ArgumentCaptor<TextMessage> captor2 = forClass(TextMessage.class);
    verify(session1, times(1)).sendMessage(captor1.capture());
    verify(session2, times(1)).sendMessage(captor2.capture());
    assertThat(List.of(captor1.getValue(), captor2.getValue()))
        .extracting(TextMessage::getPayload)
        .containsOnly(expectedPayload);
  }

  @Test
  void newConnectionMissesEarlierBroadcasts() throws Exception {
    NotificationWebSocketHandler handler = new NotificationWebSocketHandler(new ObjectMapper());
    WebSocketSession first = openSession();
    handler.afterConnectionEstablished(first);
    handler.broadcast(new NotificationDTO(1L, "task", 1L, "created", false, null, null));

    WebSocketSession second = openSession();

    handler.afterConnectionEstablished(second);
    handler.broadcast(new NotificationDTO(2L, "task", 2L, "created", false, null, null));

    verify(first, times(2)).sendMessage(any(TextMessage.class));
    verify(second, times(1)).sendMessage(any(TextMessage.class));

    ArgumentCaptor<TextMessage> secondCaptor = forClass(TextMessage.class);

    verify(second, times(1)).sendMessage(secondCaptor.capture());
    assertThat(secondCaptor.getAllValues())
        .extracting(TextMessage::getPayload)
        .noneMatch(payload -> payload.contains("created"));
  }

  @Test
  void broadcastWithNoConnectedSessionsDoesNothing() throws Exception {
    NotificationWebSocketHandler handler = new NotificationWebSocketHandler(new ObjectMapper());

    handler.broadcast(new NotificationDTO(1L, "task", 1L, "created", false, null, null));
  }

  @Test
  void broadcastToAccountDeliversOnlyToSessionsOfThatAccount() throws Exception {
    NotificationWebSocketHandler handler = new NotificationWebSocketHandler(new ObjectMapper());
    WebSocketSession accountOneSession = sessionWithAccount("account-1");
    WebSocketSession accountTwoSession = sessionWithAccount("account-2");
    handler.afterConnectionEstablished(accountOneSession);
    handler.afterConnectionEstablished(accountTwoSession);

    NotificationDTO event = new NotificationDTO(7L, "task", 7L, "deleted", false, null, null);

    handler.broadcastToAccount(event, "account-1");

    verify(accountOneSession, times(1)).sendMessage(any(TextMessage.class));
    verify(accountTwoSession, never()).sendMessage(any());
  }

  @Test
  void broadcastToAccountDeliversNothingForOtherAccounts() throws Exception {
    NotificationWebSocketHandler handler = new NotificationWebSocketHandler(new ObjectMapper());
    WebSocketSession accountOneSession = sessionWithAccount("account-1");
    handler.afterConnectionEstablished(accountOneSession);

    NotificationDTO event = new NotificationDTO(7L, "task", 7L, "deleted", false, null, null);

    handler.broadcastToAccount(event, "account-2");

    verify(accountOneSession, never()).sendMessage(any());
  }

  @Test
  void broadcastToAccountWithNullAccountIdDeliversNothing() throws Exception {
    NotificationWebSocketHandler handler = new NotificationWebSocketHandler(new ObjectMapper());
    WebSocketSession session = sessionWithAccount("account-1");
    handler.afterConnectionEstablished(session);

    NotificationDTO event = new NotificationDTO(7L, "task", 7L, "deleted", false, null, null);

    handler.broadcastToAccount(event, null);

    verify(session, never()).sendMessage(any());
  }

  @Test
  void broadcastToAccountWithNoConnectedSessionsDeliversNothing() throws Exception {
    NotificationWebSocketHandler handler = new NotificationWebSocketHandler(new ObjectMapper());

    handler.broadcastToAccount(
        new NotificationDTO(1L, "task", 1L, "created", false, null, null), "account-1");
  }

  private static WebSocketSession openSession() {
    WebSocketSession session = mock(WebSocketSession.class);
    when(session.isOpen()).thenReturn(true);
    return session;
  }

  private static WebSocketSession sessionWithAccount(String accountId) {
    WebSocketSession session = mock(WebSocketSession.class);
    when(session.isOpen()).thenReturn(true);
    when(session.getAttributes()).thenReturn(Map.of("account_id", accountId));
    return session;
  }

  private static String jsonOf(NotificationDTO event) {
    try {
      return new ObjectMapper().writeValueAsString(event);
    } catch (Exception e) {
      throw new RuntimeException(e);
    }
  }
}
