package com.taskwell.websocket.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.websocket.WebsocketServiceApplication;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.test.context.ContextConfiguration;

@SpringBootTest(
    classes = WebsocketServiceApplication.class,
    webEnvironment = WebEnvironment.RANDOM_PORT)
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class NotificationsPermitAllScopeTest {

  @Value("${local.server.port}")
  private int port;

  private final HttpClient client = HttpClient.newHttpClient();

  private int statusOf(String path) throws Exception {
    String token =
        JwtTestKeys.signJwt(
            JwtTestContextInitializer.getTestKeyPair(), "42", "42", "OWNER", "access", 300);
    HttpRequest request =
        HttpRequest.newBuilder(
                URI.create("http://localhost:" + port + path + "?access_token=" + token))
            .GET()
            .build();
    return client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
  }

  @Test
  void notificationsIsReachableWithoutAuthorizationHeaderPastTheFilterChain() throws Exception {
    assertThat(statusOf("/notifications")).isNotIn(401, 403);
  }

  @Test
  void trailingSlashNotificationsPathStillRequiresAuthentication() throws Exception {
    assertThat(statusOf("/notifications/")).isIn(401, 403);
  }

  @Test
  void otherPathsStillRequireAuthentication() throws Exception {
    assertThat(statusOf("/foo")).isIn(401, 403);
  }
}
