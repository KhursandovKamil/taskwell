package com.taskwell.authservice.client;

import com.taskwell.common.dto.EmailUsernameRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
@Slf4j
public class UserServiceClientImpl implements UserServiceClient {

  private final RestClient restClient;

  public UserServiceClientImpl(
      @Value("${userservice.url:http://localhost:8082}") String userServiceUrl) {
    this.restClient = RestClient.builder().baseUrl(userServiceUrl).build();
  }

  @Override
  public void createUser(String authorizationHeader, CreateUserRequest request) {
    restClient
        .post()
        .uri("/users")
        .header("Authorization", authorizationHeader)
        .body(request)
        .retrieve()
        .toBodilessEntity();
    log.info(
        "createUser userId={} email={} username={}",
        request.id(),
        request.email(),
        request.username());
  }

  @Override
  public void syncUser(String authorizationHeader, Long id, EmailUsernameRequest request) {
    restClient
        .put()
        .uri("/users/{id}/sync", id)
        .header("Authorization", authorizationHeader)
        .body(request)
        .retrieve()
        .toBodilessEntity();
    log.info("syncUser userId={} email={} username={}", id, request.email(), request.username());
  }
}
