package com.taskwell.websocket;

import com.taskwell.common.security.EnableJwtSecurity;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "com.taskwell.websocket")
@EnableJwtSecurity(publicPaths = "/notifications")
public class WebsocketServiceApplication {

  public static void main(String[] args) {
    SpringApplication.run(WebsocketServiceApplication.class, args);
  }
}
