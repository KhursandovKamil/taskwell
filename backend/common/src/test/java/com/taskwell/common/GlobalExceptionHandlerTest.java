package com.taskwell.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.HttpRequestMethodNotSupportedException;

class GlobalExceptionHandlerTest {

  private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

  @Test
  void handleMethodNotSupported_returns405() {
    ResponseEntity<Map<String, Object>> response =
        handler.handleMethodNotSupported(new HttpRequestMethodNotSupportedException("POST"));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.METHOD_NOT_ALLOWED);
    assertThat(response.getBody())
        .containsEntry("status", 405)
        .containsEntry("error", "Method Not Allowed")
        .containsKey("timestamp");
    assertThat((String) response.getBody().get("message")).contains("POST");
    assertThat(response.getHeaders().getAllow()).isEmpty();
  }

  @Test
  void handleMethodNotSupported_withSupportedMethods_setsAllowHeader() {
    ResponseEntity<Map<String, Object>> response =
        handler.handleMethodNotSupported(
            new HttpRequestMethodNotSupportedException("POST", List.of("PATCH")));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.METHOD_NOT_ALLOWED);
    assertThat(response.getHeaders().getAllow()).containsExactly(HttpMethod.PATCH);
  }

  @Test
  void handleException_returns500() {
    ResponseEntity<Map<String, Object>> response =
        handler.handleException(new RuntimeException("x"));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
    assertThat(response.getBody()).containsEntry("status", 500);
  }
}
