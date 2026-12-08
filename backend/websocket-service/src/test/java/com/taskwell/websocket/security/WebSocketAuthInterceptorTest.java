package com.taskwell.websocket.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.security.KeyPair;
import java.security.interfaces.RSAPublicKey;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.http.server.ServletServerHttpResponse;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.web.socket.WebSocketHandler;

class WebSocketAuthInterceptorTest {

  private static final String VALID_TOKEN;
  private static final String TAMPERED_TOKEN;
  private static final String EXPIRED_TOKEN;

  static {
    try {
      KeyPair keyPair = JwtTestKeys.generateKeyPair();
      RSAPublicKey publicKey = (RSAPublicKey) keyPair.getPublic();
      NimbusJwtDecoder decoder = NimbusJwtDecoder.withPublicKey(publicKey).build();

      VALID_TOKEN = JwtTestKeys.signJwt(keyPair, "subject-1", "account-1", "OWNER", "USER", 900);
      String signed = JwtTestKeys.signJwt(keyPair, "subject-1", "account-1", "OWNER", "USER", 900);
      char c = signed.charAt(5);
      TAMPERED_TOKEN = signed.substring(0, 5) + (c == 'A' ? 'B' : 'A') + signed.substring(6);
      EXPIRED_TOKEN = JwtTestKeys.signJwt(keyPair, "subject-1", "account-1", "OWNER", "USER", -60);

      decoder.decode(VALID_TOKEN);
      assertThatThrownBy(() -> decoder.decode(EXPIRED_TOKEN)).isInstanceOf(JwtException.class);
      assertThatThrownBy(() -> decoder.decode(TAMPERED_TOKEN)).isInstanceOf(JwtException.class);
    } catch (Exception e) {
      throw new IllegalStateException("Unable to prepare test tokens", e);
    }
  }

  private static WebSocketHandler handler() {
    return org.mockito.Mockito.mock(WebSocketHandler.class);
  }

  @Test
  void validTokenBindsAccountIdToSessionAttributes() throws Exception {
    KeyPair keyPair = JwtTestKeys.generateKeyPair();
    WebSocketAuthInterceptor interceptor =
        new WebSocketAuthInterceptor(
            NimbusJwtDecoder.withPublicKey((RSAPublicKey) keyPair.getPublic()).build());

    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notifications");
    request.addHeader("Authorization", "Bearer " + validTokenFor(keyPair, "account-1"));
    ServletServerHttpRequest servletRequest = new ServletServerHttpRequest(request);
    MockHttpServletResponse response = new MockHttpServletResponse();
    ServletServerHttpResponse servletResponse = new ServletServerHttpResponse(response);
    Map<String, Object> attributes = new HashMap<>();

    boolean accepted =
        interceptor.beforeHandshake(servletRequest, servletResponse, handler(), attributes);

    assertThat(accepted).isTrue();
    assertThat(attributes.get("account_id")).isEqualTo("account-1");
    assertThat(response.getStatus()).isEqualTo(200);
  }

  @Test
  void missingAuthorizationHeaderShouldRejectHandshakeWith401() throws Exception {
    KeyPair keyPair = JwtTestKeys.generateKeyPair();
    WebSocketAuthInterceptor interceptor =
        new WebSocketAuthInterceptor(
            NimbusJwtDecoder.withPublicKey((RSAPublicKey) keyPair.getPublic()).build());

    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notifications");
    ServletServerHttpRequest servletRequest = new ServletServerHttpRequest(request);
    MockHttpServletResponse response = new MockHttpServletResponse();
    ServletServerHttpResponse servletResponse = new ServletServerHttpResponse(response);
    Map<String, Object> attributes = new HashMap<>();

    boolean accepted =
        interceptor.beforeHandshake(servletRequest, servletResponse, handler(), attributes);

    assertThat(accepted).isFalse();
    assertThat(response.getStatus()).isEqualTo(401);
    assertThat(attributes).doesNotContainKey("account_id");
  }

  @Test
  void tamperedTokenShouldRejectHandshakeWith401() throws Exception {
    KeyPair keyPair = JwtTestKeys.generateKeyPair();
    RSAPublicKey publicKey = (RSAPublicKey) keyPair.getPublic();
    WebSocketAuthInterceptor interceptor =
        new WebSocketAuthInterceptor(NimbusJwtDecoder.withPublicKey(publicKey).build());

    String signed = JwtTestKeys.signJwt(keyPair, "subject-1", "account-1", "OWNER", "USER", 900);
    char c = signed.charAt(5);
    String tampered = signed.substring(0, 5) + (c == 'A' ? 'B' : 'A') + signed.substring(6);

    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notifications");
    request.addHeader("Authorization", "Bearer " + tampered);
    ServletServerHttpRequest servletRequest = new ServletServerHttpRequest(request);
    MockHttpServletResponse response = new MockHttpServletResponse();
    ServletServerHttpResponse servletResponse = new ServletServerHttpResponse(response);
    Map<String, Object> attributes = new HashMap<>();

    boolean accepted =
        interceptor.beforeHandshake(servletRequest, servletResponse, handler(), attributes);

    assertThat(accepted).isFalse();
    assertThat(response.getStatus()).isEqualTo(401);
  }

  @Test
  void expiredTokenShouldRejectHandshakeWith401() throws Exception {
    KeyPair keyPair = JwtTestKeys.generateKeyPair();
    WebSocketAuthInterceptor interceptor =
        new WebSocketAuthInterceptor(
            NimbusJwtDecoder.withPublicKey((RSAPublicKey) keyPair.getPublic()).build());

    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notifications");
    request.addHeader("Authorization", "Bearer " + expiredTokenFor(keyPair));
    ServletServerHttpRequest servletRequest = new ServletServerHttpRequest(request);
    MockHttpServletResponse response = new MockHttpServletResponse();
    ServletServerHttpResponse servletResponse = new ServletServerHttpResponse(response);
    Map<String, Object> attributes = new HashMap<>();

    boolean accepted =
        interceptor.beforeHandshake(servletRequest, servletResponse, handler(), attributes);

    assertThat(accepted).isFalse();
    assertThat(response.getStatus()).isEqualTo(401);
  }

  @Test
  void tokensValidatedAgainstInterceptorKeyPairOnly() throws Exception {
    KeyPair keyPair = JwtTestKeys.generateKeyPair();
    WebSocketAuthInterceptor interceptor =
        new WebSocketAuthInterceptor(
            NimbusJwtDecoder.withPublicKey((RSAPublicKey) keyPair.getPublic()).build());

    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notifications");
    request.addHeader("Authorization", "Bearer " + VALID_TOKEN);
    ServletServerHttpRequest servletRequest = new ServletServerHttpRequest(request);
    MockHttpServletResponse response = new MockHttpServletResponse();
    ServletServerHttpResponse servletResponse = new ServletServerHttpResponse(response);
    Map<String, Object> attributes = new HashMap<>();

    boolean accepted =
        interceptor.beforeHandshake(servletRequest, servletResponse, handler(), attributes);

    assertThat(accepted).isFalse();
    assertThat(response.getStatus()).isEqualTo(401);
  }

  private static String validTokenFor(KeyPair keyPair, String accountId) throws Exception {
    return JwtTestKeys.signJwt(keyPair, "subject-" + accountId, accountId, "OWNER", "USER", 900);
  }

  private static String expiredTokenFor(KeyPair keyPair) throws Exception {
    return JwtTestKeys.signJwt(keyPair, "subject-1", "account-1", "OWNER", "USER", -60);
  }
}
