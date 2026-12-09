package com.taskwell.apigateway;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.web.reactive.socket.WebSocketMessage;
import org.springframework.web.reactive.socket.client.ReactorNettyWebSocketClient;
import reactor.core.publisher.Mono;
import reactor.netty.DisposableServer;
import reactor.netty.http.server.HttpServer;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class ApiGatewayWebSocketHandshakeTest {

  private static final Duration TIMEOUT = Duration.ofSeconds(10);
  private static final String ORIGIN = "http://localhost:3000";
  private static final String BEARER = "Bearer test-token";

  private static final AtomicReference<HttpHeaders> BACKEND_HEADERS = new AtomicReference<>();
  private static final AtomicReference<String> BACKEND_PATH = new AtomicReference<>();

  private static final DisposableServer BACKEND =
      HttpServer.create()
          .host("localhost")
          .port(0)
          .route(routes ->
              routes.get(
                  "/notifications",
                  (request, response) -> {
                    BACKEND_PATH.set(request.uri());
                    HttpHeaders headers = new HttpHeaders();
                    request.requestHeaders().forEach(e -> headers.add(e.getKey(), e.getValue()));
                    BACKEND_HEADERS.set(headers);
                    return response.sendWebsocket((in, out) ->
                        out.sendString(Mono.just("hello-from-backend"))
                            .then(in.receiveFrames().then()));
                  }))
          .bindNow();

  @Value("${local.server.port}")
  private int gatewayPort;

  @DynamicPropertySource
  static void backendUri(DynamicPropertyRegistry registry) {
    registry.add("WEBSOCKET_SERVICE_URI", () -> "ws://localhost:" + BACKEND.port());
  }

  @AfterAll
  static void stopBackend() {
    BACKEND.disposeNow();
  }

  @BeforeEach
  void resetBackendState() {
    BACKEND_HEADERS.set(null);
    BACKEND_PATH.set(null);
  }

  @Test
  void upgradeThroughGatewayStaysOpenAndRelaysBackendFrames() {
    ReactorNettyWebSocketClient client = new ReactorNettyWebSocketClient();
    HttpHeaders headers = new HttpHeaders();
    headers.set(HttpHeaders.ORIGIN, ORIGIN);
    headers.set(HttpHeaders.AUTHORIZATION, BEARER);
    AtomicReference<String> received = new AtomicReference<>();

    client
        .execute(
            URI.create("ws://localhost:" + gatewayPort + "/api/notifications/ws"),
            headers,
            session ->
                session
                    .receive()
                    .map(WebSocketMessage::getPayloadAsText)
                    .next()
                    .doOnNext(received::set)
                    .then())
        .block(TIMEOUT);

    assertThat(received.get()).isEqualTo("hello-from-backend");
    assertThat(BACKEND_PATH.get())
        .as(
            "websocket upgrade must be routed to the websocket service before the notifications"
                + " wildcard route")
        .isNotNull()
        .isEqualTo("/notifications");
    HttpHeaders seen = BACKEND_HEADERS.get();
    assertThat(seen).as("backend must have received the upgrade request").isNotNull();
    assertThat(seen.get(HttpHeaders.AUTHORIZATION)).isEqualTo(List.of(BEARER));
    assertThat(seen.get(HttpHeaders.ORIGIN)).isEqualTo(List.of(ORIGIN));
  }

  @Test
  void accessTokenQueryParamSurvivesRewritePath() {
    ReactorNettyWebSocketClient client = new ReactorNettyWebSocketClient();
    HttpHeaders headers = new HttpHeaders();
    headers.set(HttpHeaders.ORIGIN, ORIGIN);

    client
        .execute(
            URI.create(
                "ws://localhost:" + gatewayPort + "/api/notifications/ws?access_token=abc.def"),
            headers,
            session -> session.receive().next().then())
        .block(TIMEOUT);

    assertThat(BACKEND_PATH.get()).isEqualTo("/notifications?access_token=abc.def");
  }

  @Test
  void upgradeFromDisallowedOriginIsRejectedByGateway() {
    ReactorNettyWebSocketClient client = new ReactorNettyWebSocketClient();
    HttpHeaders headers = new HttpHeaders();
    headers.set(HttpHeaders.ORIGIN, "http://evil.example");
    headers.set(HttpHeaders.AUTHORIZATION, BEARER);

    assertThatThrownBy(() ->
            client
                .execute(
                    URI.create("ws://localhost:" + gatewayPort + "/api/notifications/ws"),
                    headers,
                    session -> session.receive().then())
                .block(TIMEOUT))
        .hasStackTraceContaining("403");
    assertThat(BACKEND_PATH.get()).isNull();
  }
}
