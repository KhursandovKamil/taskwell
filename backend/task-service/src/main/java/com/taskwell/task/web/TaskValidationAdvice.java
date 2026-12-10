package com.taskwell.task.web;

import com.taskwell.task.client.UserLookupFailedException;
import com.taskwell.task.exception.InvalidAssigneeException;
import com.taskwell.task.exception.TaskAccessDeniedException;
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
public class TaskValidationAdvice {

  @ExceptionHandler(InvalidAssigneeException.class)
  public ResponseEntity<Map<String, Object>> handleInvalidAssignee(InvalidAssigneeException ex) {
    log.error("handleInvalidAssignee", ex);

    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.BAD_REQUEST.value());
    body.put("error", HttpStatus.BAD_REQUEST.getReasonPhrase());
    body.put("message", ex.getMessage());

    return ResponseEntity.badRequest().body(body);
  }

  @ExceptionHandler(UserLookupFailedException.class)
  public ResponseEntity<Map<String, Object>> handleUserLookupFailed(UserLookupFailedException ex) {
    log.error("handleUserLookupFailed", ex);

    Map<String, Object> body = new LinkedHashMap<>();

    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.BAD_GATEWAY.value());
    body.put("error", HttpStatus.BAD_GATEWAY.getReasonPhrase());
    body.put("message", "Could not verify the assignee");

    return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(body);
  }

  @ExceptionHandler(TaskAccessDeniedException.class)
  public ResponseEntity<Map<String, Object>> handleTaskAccessDenied(TaskAccessDeniedException ex) {
    log.error("handleTaskAccessDenied", ex);

    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.FORBIDDEN.value());
    body.put("error", HttpStatus.FORBIDDEN.getReasonPhrase());
    body.put("message", ex.getMessage());

    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(body);
  }
}
