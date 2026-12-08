package com.taskwell.websocket.config;

import com.taskwell.websocket.handler.NotificationWebSocketHandler;
import com.taskwell.websocket.security.WebSocketAuthInterceptor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
@Slf4j
public class WebSocketConfig implements WebSocketConfigurer {

  private final NotificationWebSocketHandler webSocketHandler;
  private final WebSocketAuthInterceptor webSocketAuthInterceptor;
  private final String[] allowedOrigins;

  public WebSocketConfig(
      NotificationWebSocketHandler webSocketHandler,
      WebSocketAuthInterceptor webSocketAuthInterceptor,
      @Value("${app.websocket.allowed-origins}") String[] allowedOrigins) {
    log.info("WebSocketConfig: allowedOrigins={}", allowedOrigins);

    this.webSocketHandler = webSocketHandler;
    this.webSocketAuthInterceptor = webSocketAuthInterceptor;
    this.allowedOrigins = allowedOrigins;
  }

  @Override
  public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
    registry
        .addHandler(this.webSocketHandler, "/notifications")
        .addInterceptors(this.webSocketAuthInterceptor)
        .setAllowedOrigins(this.allowedOrigins);
  }
}
