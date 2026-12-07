package com.taskwell.task.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatusCode;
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
  public UserClientResponse getUser(Long id) {
    return restClient
        .get()
        .uri("/users/{id}", id)
        .retrieve()
        .onStatus(
            HttpStatusCode::is4xxClientError,
            (request, response) -> {
              throw new UserNotFoundException(id);
            })
        .toEntity(UserClientResponse.class)
        .getBody();
  }
}
