package com.taskwell.common;

import com.taskwell.common.exception.EmailAlreadyInUseException;
import com.taskwell.common.exception.EmailVerificationTokenExpiredException;
import com.taskwell.common.exception.EmailVerificationTokenNotFoundException;
import com.taskwell.common.exception.InsufficientRoleException;
import com.taskwell.common.exception.InvalidCredentialsException;
import com.taskwell.common.exception.UserNotFoundException;
import com.taskwell.common.exception.UsernameAlreadyInUseException;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<Map<String, Object>> handleValidationExceptions(
      MethodArgumentNotValidException ex) {
    log.error("handleValidationExceptions", ex);

    Map<String, Object> body = new LinkedHashMap<>();

    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.BAD_REQUEST.value());
    body.put("error", HttpStatus.BAD_REQUEST.getReasonPhrase());
    body.put("message", "Validation failed");

    List<Map<String, String>> fieldErrors =
        ex.getBindingResult().getFieldErrors().stream()
            .map(fe -> {
              Map<String, String> fieldError = new LinkedHashMap<>();

              fieldError.put("field", fe.getField());
              fieldError.put("message", fe.getDefaultMessage());

              return fieldError;
            })
            .collect(Collectors.toList());
    body.put("fieldErrors", fieldErrors);

    return ResponseEntity.badRequest().body(body);
  }

  @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
  public ResponseEntity<Map<String, Object>> handleMethodNotSupported(
      HttpRequestMethodNotSupportedException ex) {
    log.warn("handleMethodNotSupported: {}", ex.getMessage());

    Map<String, Object> body = new LinkedHashMap<>();

    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.METHOD_NOT_ALLOWED.value());
    body.put("error", HttpStatus.METHOD_NOT_ALLOWED.getReasonPhrase());
    body.put("message", ex.getMessage());

    HttpHeaders headers = new HttpHeaders();
    Set<HttpMethod> supported = ex.getSupportedHttpMethods();

    if (supported != null) {
      headers.setAllow(supported);
    }

    return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).headers(headers).body(body);
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<Map<String, Object>> handleException(Exception ex) {
    log.error("handleException", ex);

    Map<String, Object> body = new LinkedHashMap<>();

    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.INTERNAL_SERVER_ERROR.value());
    body.put("error", HttpStatus.INTERNAL_SERVER_ERROR.getReasonPhrase());

    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
  }

  @ExceptionHandler(EmailAlreadyInUseException.class)
  public ResponseEntity<Map<String, Object>> handleEmailAlreadyInUse(
      EmailAlreadyInUseException ex) {
    log.error("handleEmailAlreadyInUse", ex);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.CONFLICT.value());
    body.put("error", HttpStatus.CONFLICT.getReasonPhrase());
    body.put("message", ex.getMessage());
    return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
  }

  @ExceptionHandler(UsernameAlreadyInUseException.class)
  public ResponseEntity<Map<String, Object>> handleUsernameAlreadyInUse(
      UsernameAlreadyInUseException ex) {
    log.error("handleUsernameAlreadyInUse", ex);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.CONFLICT.value());
    body.put("error", HttpStatus.CONFLICT.getReasonPhrase());
    body.put("message", ex.getMessage());
    return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
  }

  @ExceptionHandler(UserNotFoundException.class)
  public ResponseEntity<Map<String, Object>> handleUserNotFound(UserNotFoundException ex) {
    log.error("handleUserNotFound", ex);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.NOT_FOUND.value());
    body.put("error", HttpStatus.NOT_FOUND.getReasonPhrase());
    body.put("message", ex.getMessage());
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
  }

  @ExceptionHandler(InvalidCredentialsException.class)
  public ResponseEntity<Map<String, Object>> handleInvalidCredentials(
      InvalidCredentialsException ex) {
    log.error("handleInvalidCredentials", ex);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.UNAUTHORIZED.value());
    body.put("error", HttpStatus.UNAUTHORIZED.getReasonPhrase());
    body.put("message", ex.getMessage());
    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(body);
  }

  @ExceptionHandler(InsufficientRoleException.class)
  public ResponseEntity<Map<String, Object>> handleInsufficientRole(InsufficientRoleException ex) {
    log.error("handleInsufficientRole", ex);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.FORBIDDEN.value());
    body.put("error", HttpStatus.FORBIDDEN.getReasonPhrase());
    body.put("message", ex.getMessage());
    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(body);
  }

  @ExceptionHandler(EmailVerificationTokenNotFoundException.class)
  public ResponseEntity<Map<String, Object>> handleEmailVerificationTokenNotFound(
      EmailVerificationTokenNotFoundException ex) {
    log.error("handleEmailVerificationTokenNotFound", ex);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.NOT_FOUND.value());
    body.put("error", HttpStatus.NOT_FOUND.getReasonPhrase());
    body.put("message", ex.getMessage());
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
  }

  @ExceptionHandler(EmailVerificationTokenExpiredException.class)
  public ResponseEntity<Map<String, Object>> handleEmailVerificationTokenExpired(
      EmailVerificationTokenExpiredException ex) {
    log.error("handleEmailVerificationTokenExpired", ex);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", LocalDateTime.now());
    body.put("status", HttpStatus.GONE.value());
    body.put("error", HttpStatus.GONE.getReasonPhrase());
    body.put("message", ex.getMessage());
    return ResponseEntity.status(HttpStatus.GONE).body(body);
  }
}
