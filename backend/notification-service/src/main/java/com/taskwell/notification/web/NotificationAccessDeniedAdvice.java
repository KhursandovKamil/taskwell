package com.taskwell.notification.web;

import com.taskwell.notification.exception.NotificationAccessDeniedException;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice
public class NotificationAccessDeniedAdvice {

  @ExceptionHandler(NotificationAccessDeniedException.class)
  public ResponseEntity<Map<String, Object>> handleNotificationAccessDenied(
      NotificationAccessDeniedException ex) {
    log.error("handleNotificationAccessDenied", ex);

    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.FORBIDDEN.value());
    body.put("error", HttpStatus.FORBIDDEN.getReasonPhrase());
    body.put("message", ex.getMessage());

    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(body);
  }
}
