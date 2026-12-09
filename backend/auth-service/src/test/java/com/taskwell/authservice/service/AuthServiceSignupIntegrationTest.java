package com.taskwell.authservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.taskwell.authservice.AuthServiceApplication;
import com.taskwell.authservice.client.UserServiceClient;
import com.taskwell.authservice.dto.SignupResponse;
import com.taskwell.authservice.repository.UserRepository;
import com.taskwell.authservice.test.MigrationUtil;
import com.taskwell.authservice.test.TestKeyMaterial;
import com.taskwell.common.dto.SignupRequestDTO;
import java.io.File;
import java.security.KeyPair;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.client.HttpClientErrorException;

@SpringBootTest(
    classes = AuthServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:authsignuptest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=none",
      "auth.jwt.private-key-location=file:${java.io.tmpdir}/taskwell-auth-signup-test/jwt-private.pem",
      "auth.jwt.public-key-location=file:${java.io.tmpdir}/taskwell-auth-signup-test/jwt-public.pem"
    })
class AuthServiceSignupIntegrationTest {

  @Autowired private AuthService authService;
  @Autowired private UserRepository userRepository;
  @Autowired private JdbcTemplate jdbcTemplate;

  @MockitoBean private UserServiceClient userServiceClient;
  @MockitoBean private EmailSender emailSender;

  @BeforeAll
  static void generateTestKeys() throws Exception {
    KeyPair keyPair = TestKeyMaterial.generateRsaKeyPair();
    File privateKeyFile =
        new File(
            System.getProperty("java.io.tmpdir") + "/taskwell-auth-signup-test/jwt-private.pem");
    File publicKeyFile =
        new File(
            System.getProperty("java.io.tmpdir") + "/taskwell-auth-signup-test/jwt-public.pem");
    TestKeyMaterial.writeKeyPair(privateKeyFile, publicKeyFile, keyPair);
  }

  @BeforeEach
  void setUp() throws Exception {
    jdbcTemplate.execute("DROP TABLE IF EXISTS refresh_tokens");
    jdbcTemplate.execute("DROP TABLE IF EXISTS users");
    MigrationUtil.apply(jdbcTemplate, "V1__create_users_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_refresh_tokens_table.sql");
  }

  private SignupRequestDTO request() {
    return new SignupRequestDTO("new@example.com", "Secret1234", "Jane", "Doe", "jdoe");
  }

  @Test
  void signupShouldRollBackUserWhenDownstreamReturnsUnauthorized() {
    doThrow(
            HttpClientErrorException.create(
                HttpStatus.UNAUTHORIZED, "Unauthorized", HttpHeaders.EMPTY, new byte[0], null))
        .when(userServiceClient)
        .createUser(anyString(), any());

    assertThatThrownBy(() -> authService.signup(request()))
        .isInstanceOf(HttpClientErrorException.Unauthorized.class);

    assertThat(userRepository.findByEmail("new@example.com")).isEmpty();
    assertThat(userRepository.findByUsername("jdoe")).isEmpty();
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldPersistUserAndSendEmailAfterCommit() {
    AtomicBoolean userVisibleToOtherConnectionDuringEmail = new AtomicBoolean(false);
    doAnswer(
            inv -> {
              userVisibleToOtherConnectionDuringEmail.set(
                  CompletableFuture.supplyAsync(
                          () -> userRepository.findByEmail("new@example.com").isPresent())
                      .get());
              return null;
            })
        .when(emailSender)
        .sendVerificationEmail(anyString(), anyString());

    SignupResponse response = authService.signup(request());

    assertThat(userRepository.findById(response.accountId())).isPresent();
    verify(userServiceClient).createUser(startsWith("Bearer "), any());
    verify(emailSender).sendVerificationEmail(eq("new@example.com"), anyString());
    assertThat(userVisibleToOtherConnectionDuringEmail).isTrue();
  }

  @Test
  void signupShouldSucceedAndPersistUserWhenEmailSenderThrows() {
    doThrow(new RuntimeException("smtp down"))
        .when(emailSender)
        .sendVerificationEmail(anyString(), anyString());

    SignupResponse response = authService.signup(request());

    assertThat(userRepository.findById(response.accountId())).isPresent();
    assertThat(userRepository.findByEmail("new@example.com")).isPresent();
    verify(emailSender).sendVerificationEmail(eq("new@example.com"), anyString());
  }
}
