package com.taskwell.common.jobs;

public interface JobHandler<T> {

  String jobType();

  Class<T> requestType();

  JobFile produce(JobRequester requester, T request);
}
