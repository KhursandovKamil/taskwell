package com.taskwell.userservice;

import com.taskwell.common.security.EnableJwtSecurity;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@SpringBootApplication(scanBasePackages = "com.taskwell")
@EnableJwtSecurity(publicPaths = "/actuator/**")
@EnableJpaRepositories(basePackages = "com.taskwell")
@EntityScan(basePackages = "com.taskwell")
public class UserServiceApplication {

  public static void main(String[] args) {
    SpringApplication.run(UserServiceApplication.class, args);
  }
}
