package com.taskwell.websocket.security;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpResponse;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.web.util.UriComponentsBuilder;
import org.springframework.web.util.UriUtils;

/**
 * Rejects WebSocket handshakes that do not carry a valid Bearer JWT, and binds the authenticated
 * caller's {@code account_id} to the session attributes so push delivery can be scoped per account.
 */
@Component
public class WebSocketAuthInterceptor implements HandshakeInterceptor {

  private static final String ACCOUNT_ID_ATTRIBUTE = "account_id";
  private static final String ACCESS_TOKEN_PARAM = "access_token";

  private final JwtDecoder jwtDecoder;

  public WebSocketAuthInterceptor(JwtDecoder jwtDecoder) {
    this.jwtDecoder = jwtDecoder;
  }

  @Override
  public boolean beforeHandshake(
      ServerHttpRequest request,
      ServerHttpResponse response,
      WebSocketHandler webSocketHandler,
      Map<String, Object> attributes) {
    String token = resolveToken(request);
    if (token == null || token.isBlank()) {
      reject(response, "Missing token");
      return false;
    }

    try {
      Jwt jwt = jwtDecoder.decode(token);
      Object accountId = jwt.getClaims().get("account_id");
      if (accountId == null) {
        reject(response, "Token missing account_id claim");
        return false;
      }
      attributes.put(ACCOUNT_ID_ATTRIBUTE, accountId.toString());
      return true;
    } catch (JwtException e) {
      reject(response, "Invalid or expired token");
      return false;
    }
  }

  private static String resolveToken(ServerHttpRequest request) {
    String authHeader = request.getHeaders().getFirst("Authorization");
    if (authHeader != null) {
      return authHeader.startsWith("Bearer ") ? authHeader.substring(7) : null;
    }
    try {
      String raw =
          UriComponentsBuilder.fromUri(request.getURI())
              .build()
              .getQueryParams()
              .getFirst(ACCESS_TOKEN_PARAM);
      return raw == null ? null : UriUtils.decode(raw, StandardCharsets.UTF_8);
    } catch (IllegalArgumentException e) {
      return null;
    }
  }

  @Override
  public void afterHandshake(
      ServerHttpRequest request,
      ServerHttpResponse response,
      WebSocketHandler webSocketHandler,
      Exception exception) {
    // no-op
  }

  private static void reject(ServerHttpResponse response, String message) {
    if (response instanceof ServletServerHttpResponse servletResponse) {
      try {
        servletResponse
            .getServletResponse()
            .sendError(HttpServletResponse.SC_UNAUTHORIZED, message);
      } catch (IOException e) {
        // Response may already be committed; the handshake fails either way.
      }
    }
  }
}
