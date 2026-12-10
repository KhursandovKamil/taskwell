package com.taskwell.common.jobs;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;

class EnableJobsOptInTest {

  @Test
  void scanningWithoutOptInCreatesNoJobBeansAndNeedsNoRedis() {
    try (AnnotationConfigApplicationContext context =
        new AnnotationConfigApplicationContext(NotOptedIn.class)) {
      assertThat(context.getBeanNamesForType(JobController.class)).isEmpty();
      assertThat(context.getBeanNamesForType(JobExceptionHandler.class)).isEmpty();
      assertThat(context.getBeanNamesForType(JobService.class)).isEmpty();
      assertThat(context.getBeanNamesForType(JobStore.class)).isEmpty();
    }
  }

  @Configuration
  @ComponentScan(basePackageClasses = JobController.class)
  static class NotOptedIn {}
}
