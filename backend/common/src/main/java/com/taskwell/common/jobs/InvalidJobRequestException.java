package com.taskwell.common.jobs;

public class InvalidJobRequestException extends RuntimeException {

  public InvalidJobRequestException(Throwable cause) {
    super("Invalid job request", cause);
  }
}
