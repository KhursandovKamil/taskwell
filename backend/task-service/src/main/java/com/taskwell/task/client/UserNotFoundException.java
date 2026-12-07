package com.taskwell.task.client;

public class UserNotFoundException extends RuntimeException {

  public UserNotFoundException(Long userId) {
    super("User not found: " + userId);
  }
}
