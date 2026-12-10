package com.taskwell.task.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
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
        .uri("/users/{id}/membership", id)
        .headers(this::forwardCallerToken)
        .retrieve()
        .onStatus(
            status -> status.isSameCodeAs(HttpStatus.NOT_FOUND),
            (request, response) -> {
              throw new UserNotFoundException(id);
            })
        .onStatus(
            HttpStatusCode::is4xxClientError,
            (request, response) -> {
              throw new UserLookupFailedException(id, response.getStatusCode());
            })
        .toEntity(UserClientResponse.class)
        .getBody();
  }

  private void forwardCallerToken(HttpHeaders headers) {
    if (SecurityContextHolder.getContext().getAuthentication()
        instanceof JwtAuthenticationToken authentication) {
      headers.setBearerAuth(authentication.getToken().getTokenValue());
    }
  }
}
