package com.taskwell.authservice.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.authservice.AuthServiceApplication;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootTest(
    classes = AuthServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:authtest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect"
    })
class SecurityConfigTest {

  @Autowired private PasswordEncoder passwordEncoder;

  @Test
  void passwordEncoderShouldBeRegisteredFromSecurityConfig() {
    assertThat(passwordEncoder).isNotNull();
  }

  @Test
  void passwordEncoderShouldUseArgon2idFromEnvironmentConfiguration() {
    String encoded = passwordEncoder.encode("password");

    assertThat(encoded).startsWith("$argon2id$");
    assertThat(encoded).contains("m=65536,t=3,p=1");
  }

  @Test
  void passwordEncoderShouldVerifyCorrectPasswordAndRejectWrongPassword() {
    String encoded = passwordEncoder.encode("password");

    assertThat(passwordEncoder.matches("password", encoded)).isTrue();
    assertThat(passwordEncoder.matches("wrong", encoded)).isFalse();
  }

  @Test
  void passwordEncoderShouldReflectConfiguredParameters() {
    SecurityConfig config = new SecurityConfig();
    PasswordEncoder encoder = config.passwordEncoder(16, 32, 2, 1024, 4);

    String encoded = encoder.encode("password");

    assertThat(encoded).startsWith("$argon2id$");
    assertThat(encoded).contains("m=1024,t=4,p=2");
    assertThat(encoder.matches("password", encoded)).isTrue();
    assertThat(encoder.matches("wrong", encoded)).isFalse();
  }
}
