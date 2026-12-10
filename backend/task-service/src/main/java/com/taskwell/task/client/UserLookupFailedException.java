package com.taskwell.task.client;

import org.springframework.http.HttpStatusCode;

public class UserLookupFailedException extends RuntimeException {

  public UserLookupFailedException(Long userId, HttpStatusCode status) {
    super("user-service returned " + status.value() + " for user " + userId);
  }
}
