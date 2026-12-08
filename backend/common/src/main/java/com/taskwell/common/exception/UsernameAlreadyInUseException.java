package com.taskwell.common.exception;

public class UsernameAlreadyInUseException extends RuntimeException {

  public UsernameAlreadyInUseException(String message) {
    super(message);
  }
}
