package com.taskwell.authservice.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.authservice.AuthServiceApplication;
import com.taskwell.authservice.entity.Role;
import com.taskwell.authservice.entity.User;
import com.taskwell.authservice.repository.UserRepository;
import com.taskwell.authservice.service.EmailSender;
import com.taskwell.authservice.service.PasswordService;
import com.taskwell.authservice.test.MigrationUtil;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(
    classes = AuthServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:authcontrollertest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=none"
    })
@AutoConfigureMockMvc
@Import(AuthControllerTest.TestConfig.class)
@Transactional
class AuthControllerTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private UserRepository userRepository;
  @Autowired private EmailSender emailSender;
  @Autowired private PasswordService passwordService;

  @BeforeEach
  void setUp() throws Exception {
    reset(emailSender, passwordService);
    jdbcTemplate.execute("DROP TABLE IF EXISTS refresh_tokens");
    jdbcTemplate.execute("DROP TABLE IF EXISTS users");
    MigrationUtil.apply(jdbcTemplate, "V1__create_users_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_refresh_tokens_table.sql");
    when(passwordService.hashPassword(anyString())).thenReturn("hashed-value");
  }

  @Test
  void signupShouldCreateUnverifiedAccountAndSendVerificationEmail() throws Exception {
    String body =
        """
        {"email":"new@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.accountId").isNumber());

    Optional<User> account = userRepository.findByEmail("new@example.com");
    assertThat(account).isPresent();
    assertThat(account.get().getRole()).isEqualTo(Role.OWNER);
    assertThat(account.get().getIsVerified()).isFalse();
    assertThat(account.get().getParentId()).isNull();
    assertThat(account.get().getEmailVerificationToken()).isNotNull();
    assertThat(account.get().getEmailVerificationExpiresAt()).isNotNull();

    ArgumentCaptor<String> toCaptor = ArgumentCaptor.forClass(String.class);
    ArgumentCaptor<String> tokenCaptor = ArgumentCaptor.forClass(String.class);
    verify(emailSender).sendVerificationEmail(toCaptor.capture(), tokenCaptor.capture());
    assertThat(toCaptor.getValue()).isEqualTo("new@example.com");
    assertThat(tokenCaptor.getValue()).isEqualTo(account.get().getEmailVerificationToken());
  }

  @Test
  void signupShouldRejectBlankEmail() throws Exception {
    String body =
        """
        {"email":"   ","password":"Secret1234","firstName":"Jane","lastName":"Doe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.status").value(400))
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldRejectInvalidEmail() throws Exception {
    String body =
        """
        {"email":"not-an-email","password":"Secret1234","firstName":"Jane","lastName":"Doe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldRejectMissingPassword() throws Exception {
    String body =
        """
        {"email":"new@example.com","password":"","firstName":"Jane","lastName":"Doe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldReturnConflictWhenEmailAlreadyInUse() throws Exception {
    User existing = new User();
    existing.setEmail("existing@example.com");
    existing.setPasswordHash("hash");
    existing.setFirstName("Jane");
    existing.setLastName("Doe");
    existing.setRole(Role.OWNER);
    userRepository.save(existing);

    String body =
        """
        {"email":"existing@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isConflict());

    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void forgotPasswordShouldSendTempPasswordAndUpdateHashForExistingUser() throws Exception {
    User user = new User();
    user.setEmail("user@example.com");
    user.setPasswordHash("original-hash");
    user.setFirstName("John");
    user.setLastName("Smith");
    user.setRole(Role.USER);
    userRepository.save(user);

    mockMvc
        .perform(
            post("/auth/forgot-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"user@example.com\"}"))
        .andExpect(status().isNoContent());

    verify(emailSender).sendTempPasswordEmail(eq("user@example.com"), anyString());

    Optional<User> updated = userRepository.findByEmail("user@example.com");
    assertThat(updated).isPresent();
    assertThat(updated.get().getPasswordHash()).isEqualTo("hashed-value");
  }

  @Test
  void forgotPasswordShouldReturnNoContentWithoutSendingWhenEmailUnknown() throws Exception {
    mockMvc
        .perform(
            post("/auth/forgot-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"unknown@example.com\"}"))
        .andExpect(status().isNoContent());

    verify(emailSender, never()).sendTempPasswordEmail(anyString(), anyString());
  }

  @Test
  void forgotPasswordShouldRejectBlankEmail() throws Exception {
    mockMvc
        .perform(
            post("/auth/forgot-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"   \"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(emailSender, never()).sendTempPasswordEmail(anyString(), anyString());
  }

  @Test
  void forgotPasswordShouldRejectInvalidEmail() throws Exception {
    mockMvc
        .perform(
            post("/auth/forgot-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"not-an-email\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(emailSender, never()).sendTempPasswordEmail(anyString(), anyString());
  }

  @TestConfiguration
  static class TestConfig {

    @Bean
    @Primary
    EmailSender emailSender() {
      return mock(EmailSender.class);
    }

    @Bean
    @Primary
    PasswordService passwordService() {
      return mock(PasswordService.class);
    }
  }
}
