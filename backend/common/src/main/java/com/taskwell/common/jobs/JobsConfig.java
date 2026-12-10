package com.taskwell.common.jobs;

import jakarta.validation.Validator;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import tools.jackson.databind.ObjectMapper;

public class JobsConfig {

  private static final int WORKER_THREADS = 4;
  private static final int WAITING_JOBS = 100;

  @Bean(defaultCandidate = false)
  public ThreadPoolTaskExecutor jobExecutor() {
    ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();

    executor.setCorePoolSize(WORKER_THREADS);
    executor.setMaxPoolSize(WORKER_THREADS);
    executor.setQueueCapacity(WAITING_JOBS);
    executor.setThreadNamePrefix("job-");

    return executor;
  }

  @Bean
  public JobStore jobStore(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
    return new JobStore(redisTemplate, objectMapper);
  }

  @Bean
  public JobService jobService(
      List<JobHandler<?>> handlers,
      JobStore jobStore,
      @Qualifier("jobExecutor") ThreadPoolTaskExecutor jobExecutor,
      ObjectMapper objectMapper,
      Validator validator) {
    return new JobService(handlers, jobStore, jobExecutor, objectMapper, validator);
  }
}
