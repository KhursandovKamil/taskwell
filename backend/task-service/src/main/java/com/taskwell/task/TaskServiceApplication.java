package com.taskwell.task;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

/**
 * Task service application.
 * Component scanning, repository scanning and entity scanning cover both the
 * task domain package and the audit logging package (ticket 03).
 */
@SpringBootApplication(scanBasePackages = "com.taskwell")
@EnableJpaRepositories(basePackages = "com.taskwell")
@EntityScan(basePackages = "com.taskwell")
public class TaskServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(TaskServiceApplication.class, args);
    }
}
