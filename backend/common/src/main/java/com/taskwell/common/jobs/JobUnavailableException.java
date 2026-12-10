package com.taskwell.common.jobs;

public class JobUnavailableException extends RuntimeException {

  public JobUnavailableException(Throwable cause) {
    super("Job cannot be accepted", cause);
  }
}
