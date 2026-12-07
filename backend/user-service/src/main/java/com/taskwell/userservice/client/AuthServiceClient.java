package com.taskwell.userservice.client;

import com.taskwell.common.dto.EmailUsernameRequest;

public interface AuthServiceClient {

  void syncUser(String authorizationHeader, Long id, EmailUsernameRequest request);
}
