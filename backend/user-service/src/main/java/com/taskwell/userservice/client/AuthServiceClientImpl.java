package com.taskwell.userservice.client;

import com.taskwell.common.dto.EmailUsernameRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
@Slf4j
public class AuthServiceClientImpl implements AuthServiceClient {

  private final RestClient restClient;

  public AuthServiceClientImpl(
      @Value("${authservice.url:http://localhost:8081}") String authServiceUrl) {
    this.restClient = RestClient.builder().baseUrl(authServiceUrl).build();
  }

  @Override
  public void syncUser(String authorizationHeader, Long id, EmailUsernameRequest request) {
    restClient
        .put()
        .uri("/auth/users/{id}/sync", id)
        .header("Authorization", authorizationHeader)
        .body(request)
        .retrieve()
        .toBodilessEntity();
    log.info("syncUser userId={} email={} username={}", id, request.email(), request.username());
  }
}
