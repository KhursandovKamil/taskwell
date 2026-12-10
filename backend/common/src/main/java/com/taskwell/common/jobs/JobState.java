package com.taskwell.common.jobs;

public record JobState(
    JobRequester requester, JobStatus status, String filename, String contentType) {

  static JobState inProgress(JobRequester requester) {
    return new JobState(requester, JobStatus.IN_PROGRESS, null, null);
  }

  JobState failed() {
    return new JobState(requester, JobStatus.FAILED, null, null);
  }

  JobState done(JobFile file) {
    return new JobState(requester, JobStatus.DONE, file.filename(), file.contentType());
  }
}
