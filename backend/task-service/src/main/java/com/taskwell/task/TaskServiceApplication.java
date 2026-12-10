package com.taskwell.task;

import com.taskwell.common.jobs.EnableJobs;
import com.taskwell.common.security.EnableJwtSecurity;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@SpringBootApplication(scanBasePackages = "com.taskwell")
@EnableJwtSecurity
@EnableJobs
@EnableJpaRepositories(basePackages = "com.taskwell")
@EntityScan(basePackages = "com.taskwell")
public class TaskServiceApplication {

  public static void main(String[] args) {
    SpringApplication.run(TaskServiceApplication.class, args);
  }
}
