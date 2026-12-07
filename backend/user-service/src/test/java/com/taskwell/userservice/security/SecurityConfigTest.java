package com.taskwell.userservice.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.userservice.UserServiceApplication;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

@SpringBootTest(
    classes = UserServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:usertest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=create-drop",
      "spring.flyway.enabled=false"
    })
class SecurityConfigTest {

  @Autowired private ApplicationContext applicationContext;

  @Test
  void securityBeansShouldBeRegistered() {
    assertThat(applicationContext.getBean(JwtDecoder.class)).isNotNull();
    assertThat(applicationContext.getBean(JwtAuthenticationConverter.class)).isNotNull();
    assertThat(applicationContext.getBean(SecurityFilterChain.class)).isNotNull();
  }
}
