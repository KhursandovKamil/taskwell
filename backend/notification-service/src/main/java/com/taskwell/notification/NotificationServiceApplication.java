package com.taskwell.notification;

import com.taskwell.common.security.EnableJwtSecurity;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.kafka.annotation.EnableKafka;

@SpringBootApplication(scanBasePackages = "com.taskwell")
@EnableJwtSecurity
@EnableJpaRepositories(basePackages = "com.taskwell")
@EntityScan(basePackages = "com.taskwell")
@EnableKafka
public class NotificationServiceApplication {

  public static void main(String[] args) {
    SpringApplication.run(NotificationServiceApplication.class, args);
  }
}
