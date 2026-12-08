package com.taskwell.common.exception;

public class EmailVerificationTokenNotFoundException extends RuntimeException {

  public EmailVerificationTokenNotFoundException(String message) {
    super(message);
  }
}
