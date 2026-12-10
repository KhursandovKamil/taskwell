package com.taskwell.task.client;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.client.HttpServerErrorException;

class UserServiceClientImplTest {

  private final AtomicReference<String> requestedPath = new AtomicReference<>();
  private final AtomicReference<String> authorizationHeader = new AtomicReference<>();
  private HttpServer userService;
  private UserServiceClientImpl client;
  private int responseStatus = 200;

  @BeforeEach
  void setUp() throws IOException {
    userService = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    userService.createContext(
        "/",
        exchange -> {
          requestedPath.set(exchange.getRequestURI().getPath());
          authorizationHeader.set(exchange.getRequestHeaders().getFirst("Authorization"));

          byte[] body =
              "{\"id\":7,\"parentId\":1,\"isDeleted\":false}".getBytes(StandardCharsets.UTF_8);

          exchange.getResponseHeaders().add("Content-Type", "application/json");
          exchange.sendResponseHeaders(responseStatus, body.length);
          exchange.getResponseBody().write(body);
          exchange.close();
        });
    userService.start();
    client = new UserServiceClientImpl("http://127.0.0.1:" + userService.getAddress().getPort());
  }

  @AfterEach
  void tearDown() {
    userService.stop(0);
    SecurityContextHolder.clearContext();
  }

  @Test
  void getUserShouldForwardCallerTokenToMembershipEndpoint() {
    authenticateWithToken("caller-token");

    UserClientResponse response = client.getUser(7L);

    assertThat(response).isEqualTo(new UserClientResponse(7L, false, 1L));
    assertThat(requestedPath.get()).isEqualTo("/users/7/membership");
    assertThat(authorizationHeader.get()).isEqualTo("Bearer caller-token");
  }

  @Test
  void getUserShouldSendNoAuthorizationHeaderWithoutAuthenticatedCaller() {
    client.getUser(7L);

    assertThat(authorizationHeader.get()).isNull();
  }

  @Test
  void getUserShouldReportUnknownUserOnNotFound() {
    responseStatus = 404;

    assertThatThrownBy(() -> client.getUser(7L)).isInstanceOf(UserNotFoundException.class);
  }

  @ParameterizedTest
  @ValueSource(ints = {400, 401, 403, 409, 429})
  void getUserShouldReportFailedLookupOnOtherClientErrors(int status) {
    responseStatus = status;

    assertThatThrownBy(() -> client.getUser(7L))
        .isInstanceOf(UserLookupFailedException.class)
        .hasMessageContaining(String.valueOf(status));
  }

  @Test
  void getUserShouldPropagateServerErrors() {
    responseStatus = 500;

    assertThatThrownBy(() -> client.getUser(7L)).isInstanceOf(HttpServerErrorException.class);
  }

  private void authenticateWithToken(String tokenValue) {
    Jwt jwt = Jwt.withTokenValue(tokenValue).header("alg", "RS256").subject("5").build();

    SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt));
  }
}
