package com.taskwell.authservice.client;

import com.taskwell.common.dto.EmailUsernameRequest;

public interface UserServiceClient {

  record CreateUserRequest(
      Long id, String email, String username, String firstName, String lastName) {}

  void createUser(String authorizationHeader, CreateUserRequest request);

  void syncUser(String authorizationHeader, Long id, EmailUsernameRequest request);
}
