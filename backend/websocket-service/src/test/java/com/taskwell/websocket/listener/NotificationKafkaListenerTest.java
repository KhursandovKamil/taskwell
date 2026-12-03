package com.taskwell.websocket.listener;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskwell.websocket.dto.NotificationEvent;
import com.taskwell.websocket.handler.NotificationWebSocketHandler;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.ObjectMapper;

class NotificationKafkaListenerTest {

    @Test
    void consumeShouldPushEventToAllSessionsExactlyOnce() throws Exception {
        NotificationWebSocketHandler webSocketHandler =
                new NotificationWebSocketHandler(new ObjectMapper());
        NotificationKafkaListener listener = new NotificationKafkaListener(webSocketHandler);

        WebSocketSession session1 = openSession();
        WebSocketSession session2 = openSession();
        webSocketHandler.afterConnectionEstablished(session1);
        webSocketHandler.afterConnectionEstablished(session2);

        NotificationEvent event =
                new NotificationEvent("task", 42L, "Task updated", "Status changed", "/tasks/42");

        listener.consume(event);

        verify(session1, times(1)).sendMessage(any(TextMessage.class));
        verify(session2, times(1)).sendMessage(any(TextMessage.class));
    }

    @Test
    void consumeShouldSendSerializedEventPayloadToEachSession() throws Exception {
        NotificationWebSocketHandler webSocketHandler =
                new NotificationWebSocketHandler(new ObjectMapper());
        NotificationKafkaListener listener = new NotificationKafkaListener(webSocketHandler);

        WebSocketSession session = openSession();
        webSocketHandler.afterConnectionEstablished(session);

        NotificationEvent event =
                new NotificationEvent("task", 7L, "Task deleted", "Removed", "/tasks/7");
        String expectedPayload = jsonOf(event);

        listener.consume(event);

        ArgumentCaptor<TextMessage> captor = ArgumentCaptor.forClass(TextMessage.class);
        verify(session, times(1)).sendMessage(captor.capture());
        assertThat(captor.getValue().getPayload()).isEqualTo(expectedPayload);
    }

    @Test
    void consumeShouldSkipNullEventWithoutPushing() throws Exception {
        NotificationWebSocketHandler webSocketHandler =
                new NotificationWebSocketHandler(new ObjectMapper());
        NotificationKafkaListener listener = new NotificationKafkaListener(webSocketHandler);

        WebSocketSession session = openSession();
        webSocketHandler.afterConnectionEstablished(session);

        listener.consume(null);

        verify(session, never()).sendMessage(any());
    }

    @Test
    void consumeShouldNotPushWhenNoSessionsConnected() throws Exception {
        NotificationWebSocketHandler webSocketHandler =
                new NotificationWebSocketHandler(new ObjectMapper());
        NotificationKafkaListener listener = new NotificationKafkaListener(webSocketHandler);

        listener.consume(new NotificationEvent("task", 1L, "Task created", "New task", "/tasks/1"));
    }

    private static WebSocketSession openSession() {
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.isOpen()).thenReturn(true);
        return session;
    }

    private static String jsonOf(NotificationEvent event) {
        try {
            return new ObjectMapper().writeValueAsString(event);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
