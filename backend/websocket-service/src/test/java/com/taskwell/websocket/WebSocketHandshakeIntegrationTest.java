package com.taskwell.websocket;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.taskwell.common.dto.NotificationDTO;
import com.taskwell.websocket.handler.NotificationWebSocketHandler;
import com.taskwell.websocket.security.JwtTestContextInitializer;
import com.taskwell.websocket.security.JwtTestKeys;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@SpringBootTest(
    classes = WebsocketServiceApplication.class,
    webEnvironment = WebEnvironment.RANDOM_PORT)
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class WebSocketHandshakeIntegrationTest {

  private static final String ALLOWED_ORIGIN = "http://localhost:3000";

  @Value("${local.server.port}")
  private int port;

  @Autowired private NotificationWebSocketHandler handler;

  private final List<WebSocketSession> sessions = new ArrayList<>();

  @AfterEach
  void closeSessions() throws Exception {
    for (WebSocketSession session : sessions) {
      if (session.isOpen()) {
        session.close();
      }
    }
    sessions.clear();
  }

  @Test
  void validTokenHandshakeSucceedsAndSessionStaysOpen() throws Exception {
    RecordingClientHandler client = new RecordingClientHandler();

    WebSocketSession session = connect(client, ALLOWED_ORIGIN, bearer("42"));

    assertThat(client.closed.poll(500, TimeUnit.MILLISECONDS)).isNull();
    assertThat(session.isOpen()).isTrue();
  }

  @Test
  void pushIsDeliveredOverRealConnectionToMatchingAccountOnly() throws Exception {
    RecordingClientHandler owner = new RecordingClientHandler();
    RecordingClientHandler other = new RecordingClientHandler();
    WebSocketSession ownerSession = connect(owner, ALLOWED_ORIGIN, bearer("42"));
    connect(other, ALLOWED_ORIGIN, bearer("43"));
    NotificationDTO notification =
        new NotificationDTO(5L, "task", 5L, "created", false, null, null);

    String payload = null;
    long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
    while (payload == null && System.nanoTime() < deadline) {
      handler.broadcastToAccount(notification, "42");
      payload = owner.messages.poll(200, TimeUnit.MILLISECONDS);
    }

    assertThat(payload).contains("\"id\":5");
    assertThat(other.messages.poll(500, TimeUnit.MILLISECONDS)).isNull();
    assertThat(ownerSession.isOpen()).isTrue();
  }

  @Test
  void accessTokenQueryParamHandshakeSucceedsWithoutAuthorizationHeader() throws Exception {
    RecordingClientHandler client = new RecordingClientHandler();
    WebSocketHttpHeaders headers = new WebSocketHttpHeaders();
    headers.set(HttpHeaders.ORIGIN, ALLOWED_ORIGIN);
    String token = bearer("42").substring("Bearer ".length());

    WebSocketSession session =
        new StandardWebSocketClient()
            .execute(
                client,
                headers,
                URI.create("ws://localhost:" + port + "/notifications?access_token=" + token))
            .get(10, TimeUnit.SECONDS);
    sessions.add(session);

    assertThat(client.closed.poll(500, TimeUnit.MILLISECONDS)).isNull();
    assertThat(session.isOpen()).isTrue();
  }

  @Test
  void invalidAccessTokenQueryParamIsRejectedWith401() {
    WebSocketHttpHeaders headers = new WebSocketHttpHeaders();
    headers.set(HttpHeaders.ORIGIN, ALLOWED_ORIGIN);

    assertThatThrownBy(() ->
            new StandardWebSocketClient()
                .execute(
                    new RecordingClientHandler(),
                    headers,
                    URI.create("ws://localhost:" + port + "/notifications?access_token=bad"))
                .get(10, TimeUnit.SECONDS))
        .hasStackTraceContaining("401");
  }

  @Test
  void handshakeWithoutTokenIsRejectedWith401() {
    assertThatThrownBy(() -> connect(new RecordingClientHandler(), ALLOWED_ORIGIN, null))
        .hasStackTraceContaining("401");
  }

  @Test
  void handshakeFromDisallowedOriginIsRejectedWith403() throws Exception {
    assertThatThrownBy(
            () -> connect(new RecordingClientHandler(), "http://evil.example", bearer("42")))
        .hasStackTraceContaining("403");
  }

  private WebSocketSession connect(RecordingClientHandler client, String origin, String token)
      throws Exception {
    WebSocketHttpHeaders headers = new WebSocketHttpHeaders();
    headers.set(HttpHeaders.ORIGIN, origin);
    if (token != null) {
      headers.set(HttpHeaders.AUTHORIZATION, token);
    }
    WebSocketSession session =
        new StandardWebSocketClient()
            .execute(client, headers, URI.create("ws://localhost:" + port + "/notifications"))
            .get(10, TimeUnit.SECONDS);
    sessions.add(session);
    return session;
  }

  private String bearer(String accountId) throws Exception {
    return "Bearer "
        + JwtTestKeys.signJwt(
            JwtTestContextInitializer.getTestKeyPair(),
            accountId,
            accountId,
            "OWNER",
            "access",
            300);
  }

  private static final class RecordingClientHandler extends TextWebSocketHandler {
    private final BlockingQueue<String> messages = new LinkedBlockingQueue<>();
    private final BlockingQueue<CloseStatus> closed = new LinkedBlockingQueue<>();

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
      messages.add(message.getPayload());
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
      closed.add(status);
    }
  }
}
