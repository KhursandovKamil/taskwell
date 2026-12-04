package com.taskwell.websocket.config;

import com.taskwell.websocket.handler.NotificationWebSocketHandler;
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
    private final String[] allowedOrigins;

    public WebSocketConfig(
            NotificationWebSocketHandler webSocketHandler,
            @Value("${app.websocket.allowed-origins}") String[] allowedOrigins) {
        log.info("WebSocketConfig: allowedOrigins={}", allowedOrigins);

        this.webSocketHandler = webSocketHandler;
        this.allowedOrigins = allowedOrigins;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(this.webSocketHandler, "/notifications")
                .setAllowedOrigins(this.allowedOrigins);
    }
}
