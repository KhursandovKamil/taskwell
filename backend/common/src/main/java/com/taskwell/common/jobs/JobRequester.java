package com.taskwell.common.jobs;

import java.util.Objects;

public record JobRequester(String accountId, String subjectId, String role) {

  public boolean isSamePerson(JobRequester other) {
    return Objects.equals(accountId, other.accountId) && Objects.equals(subjectId, other.subjectId);
  }
}
