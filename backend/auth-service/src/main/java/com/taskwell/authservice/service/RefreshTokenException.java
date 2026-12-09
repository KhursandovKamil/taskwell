package com.taskwell.authservice.service;

import com.taskwell.common.exception.InvalidCredentialsException;

public class RefreshTokenException extends InvalidCredentialsException {

  public RefreshTokenException(String message) {
    super(message);
  }
}
