package com.taskwell.common.jobs;

import jakarta.validation.ConstraintViolationException;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@Slf4j
@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(assignableTypes = JobController.class)
@ConditionalOnBean(annotation = EnableJobs.class)
public class JobExceptionHandler {

  @ExceptionHandler(MethodArgumentTypeMismatchException.class)
  public ResponseEntity<Void> handleMalformedJobId() {
    return ResponseEntity.notFound().build();
  }

  @ExceptionHandler({
    HttpMessageNotReadableException.class,
    InvalidJobRequestException.class,
    ConstraintViolationException.class
  })
  public ResponseEntity<Map<String, Object>> handleInvalidRequest(Exception ex) {
    Throwable reason = ex instanceof InvalidJobRequestException ? ex.getCause() : ex;

    log.warn("Invalid job request: {}", reason.getClass().getSimpleName());

    return errorResponse(HttpStatus.BAD_REQUEST, "Invalid job request");
  }

  @ExceptionHandler(JobUnavailableException.class)
  public ResponseEntity<Map<String, Object>> handleUnavailableJob(JobUnavailableException ex) {
    log.warn("Job refused", ex);

    return errorResponse(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage());
  }

  private ResponseEntity<Map<String, Object>> errorResponse(HttpStatus status, String message) {
    Map<String, Object> body = new LinkedHashMap<>();

    body.put("timestamp", LocalDateTime.now());
    body.put("status", status.value());
    body.put("error", status.getReasonPhrase());
    body.put("message", message);

    return ResponseEntity.status(status).body(body);
  }
}
