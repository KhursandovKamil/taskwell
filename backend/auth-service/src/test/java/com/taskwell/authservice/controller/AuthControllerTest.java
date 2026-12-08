package com.taskwell.authservice.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.crypto.RSASSAVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.taskwell.authservice.AuthServiceApplication;
import com.taskwell.authservice.client.UserServiceClient;
import com.taskwell.authservice.entity.Role;
import com.taskwell.authservice.entity.User;
import com.taskwell.authservice.repository.UserRepository;
import com.taskwell.authservice.service.EmailSender;
import com.taskwell.authservice.service.PasswordService;
import com.taskwell.authservice.test.MigrationUtil;
import com.taskwell.authservice.test.TestKeyMaterial;
import com.taskwell.common.dto.EmailUsernameRequest;
import java.io.File;
import java.security.KeyPair;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeAll;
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
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.transaction.TestTransaction;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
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
      "spring.jpa.hibernate.ddl-auto=none",
      "spring.main.allow-bean-definition-overriding=true",
      "auth.jwt.private-key-location=file:${java.io.tmpdir}/taskwell-auth-controller-test/jwt-private.pem",
      "auth.jwt.public-key-location=file:${java.io.tmpdir}/taskwell-auth-controller-test/jwt-public.pem"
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
  @Autowired private UserServiceClient userServiceClient;
  @Autowired private JwtDecoder jwtDecoder;

  private static RSAPublicKey testPublicKey;

  @BeforeAll
  static void generateTestKeys() throws Exception {
    KeyPair keyPair = TestKeyMaterial.generateRsaKeyPair();
    testPublicKey = TestKeyMaterial.publicKey(keyPair);
    File privateKeyFile =
        new File(
            System.getProperty("java.io.tmpdir")
                + "/taskwell-auth-controller-test/jwt-private.pem");
    File publicKeyFile =
        new File(
            System.getProperty("java.io.tmpdir") + "/taskwell-auth-controller-test/jwt-public.pem");
    TestKeyMaterial.writeKeyPair(privateKeyFile, publicKeyFile, keyPair);
  }

  @BeforeEach
  void setUp() throws Exception {
    reset(emailSender, passwordService, userServiceClient, jwtDecoder);
    jdbcTemplate.execute("DROP TABLE IF EXISTS refresh_tokens");
    jdbcTemplate.execute("DROP TABLE IF EXISTS users");
    MigrationUtil.apply(jdbcTemplate, "V1__create_users_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_refresh_tokens_table.sql");
    when(passwordService.hashPassword(anyString())).thenReturn("hashed-value");
    doNothing().when(userServiceClient).createUser(anyString(), any());
    doNothing().when(userServiceClient).syncUser(anyString(), anyLong(), any());
  }

  private Jwt jwt(String role, String accountId, String subject) {
    Jwt jwt = mock(Jwt.class);
    when(jwt.getClaims()).thenReturn(Map.of("role", role, "account_id", accountId, "sub", subject));
    when(jwt.getSubject()).thenReturn(subject);
    when(jwt.getTokenValue()).thenReturn("token");
    when(jwt.getHeaders()).thenReturn(Map.of("alg", "RS256"));
    Instant now = Instant.now();
    when(jwt.getIssuedAt()).thenReturn(now);
    when(jwt.getExpiresAt()).thenReturn(now.plusSeconds(900));
    return jwt;
  }

  private void token(String role, String accountId, String subject) {
    Jwt jwtToken = jwt(role, accountId, subject);
    when(jwtDecoder.decode(anyString())).thenReturn(jwtToken);
  }

  @Test
  void signupShouldCreateAuthUserAndCallUserServiceWithSameId() throws Exception {
    String body =
        """
        {"email":"new@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"jdoe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.accountId").isNumber());

    Optional<User> account = userRepository.findByEmail("new@example.com");
    assertThat(account).isPresent();
    assertThat(account.get().getUsername()).isEqualTo("jdoe");
    assertThat(account.get().getRole()).isEqualTo(Role.OWNER);
    assertThat(account.get().getIsVerified()).isFalse();
    assertThat(account.get().getParentId()).isNull();
    assertThat(account.get().getEmailVerificationToken()).isNotNull();
    assertThat(account.get().getEmailVerificationExpiresAt()).isNotNull();

    ArgumentCaptor<String> headerCaptor = ArgumentCaptor.forClass(String.class);
    ArgumentCaptor<UserServiceClient.CreateUserRequest> requestCaptor =
        ArgumentCaptor.forClass(UserServiceClient.CreateUserRequest.class);
    verify(userServiceClient).createUser(headerCaptor.capture(), requestCaptor.capture());
    assertThat(requestCaptor.getValue().id()).isEqualTo(account.get().getId());
    assertThat(requestCaptor.getValue().email()).isEqualTo("new@example.com");
    assertThat(requestCaptor.getValue().username()).isEqualTo("jdoe");
    assertThat(requestCaptor.getValue().firstName()).isEqualTo("Jane");
    assertThat(requestCaptor.getValue().lastName()).isEqualTo("Doe");

    verify(emailSender)
        .sendVerificationEmail("new@example.com", account.get().getEmailVerificationToken());
  }

  @Test
  void loginShouldWorkAfterSignupAndEmailVerification() throws Exception {
    String body =
        """
        {"email":"new@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"jdoe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isOk());

    Optional<User> account = userRepository.findByEmail("new@example.com");
    assertThat(account).isPresent();

    when(passwordService.verifyPassword("Secret1234", account.get().getPasswordHash()))
        .thenReturn(true);

    mockMvc
        .perform(
            post("/auth/verify-email")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + account.get().getEmailVerificationToken() + "\"}"))
        .andExpect(status().isNoContent());

    mockMvc
        .perform(
            post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"new@example.com\",\"password\":\"Secret1234\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.accessToken").isNotEmpty());
  }

  @Test
  void signupShouldFailWhenUserServiceIsUnavailable() throws Exception {
    doThrow(new RuntimeException("user-service down"))
        .when(userServiceClient)
        .createUser(anyString(), any());

    String body =
        """
        {"email":"unavailable@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"unavailableuser"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isInternalServerError());

    assertThat(TestTransaction.isFlaggedForRollback()).isTrue();
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldFailWhenUserServiceRejectsTheRow() throws Exception {
    doThrow(
            new org.springframework.web.client.HttpClientErrorException(
                org.springframework.http.HttpStatus.CONFLICT))
        .when(userServiceClient)
        .createUser(anyString(), any());

    String body =
        """
        {"email":"reject@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"rejectuser"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isInternalServerError());

    assertThat(TestTransaction.isFlaggedForRollback()).isTrue();
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldRejectBlankEmail() throws Exception {
    String body =
        """
        {"email":"   ","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"jdoe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.status").value(400))
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(userServiceClient, never()).createUser(anyString(), any());
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldRejectInvalidEmail() throws Exception {
    String body =
        """
        {"email":"not-an-email","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"jdoe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(userServiceClient, never()).createUser(anyString(), any());
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldRejectMissingPassword() throws Exception {
    String body =
        """
        {"email":"new@example.com","password":"","firstName":"Jane","lastName":"Doe","username":"jdoe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(userServiceClient, never()).createUser(anyString(), any());
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldRejectBlankUsername() throws Exception {
    String body =
        """
        {"email":"new@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"   "}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(userServiceClient, never()).createUser(anyString(), any());
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldReturnConflictWhenUsernameAlreadyInUse() throws Exception {
    User existing = new User();
    existing.setEmail("other@example.com");
    existing.setPasswordHash("hash");
    existing.setUsername("taken");
    existing.setRole(Role.OWNER);
    userRepository.save(existing);

    String body =
        """
        {"email":"new@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"taken"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isConflict());

    verify(userServiceClient, never()).createUser(anyString(), any());
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void signupShouldReturnConflictWhenEmailAlreadyInUse() throws Exception {
    User existing = new User();
    existing.setEmail("existing@example.com");
    existing.setPasswordHash("hash");
    existing.setUsername("existing");
    existing.setRole(Role.OWNER);
    userRepository.save(existing);

    String body =
        """
        {"email":"existing@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"jdoe"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isConflict());

    verify(userServiceClient, never()).createUser(anyString(), any());
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  @Test
  void registerUserShouldCreateAuthUserAndCallUserServiceUnderCallersAccount() throws Exception {
    token("OWNER", "1", "1");

    String body =
        """
        {"email":"alice@example.com","password":"Secret1234","firstName":"Alice","lastName":"Example","role":"USER","username":"alice"}
        """;

    mockMvc
        .perform(
            post("/auth/register-user")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isOk());

    Optional<User> user = userRepository.findByEmail("alice@example.com");
    assertThat(user).isPresent();
    assertThat(user.get().getUsername()).isEqualTo("alice");
    assertThat(user.get().getRole()).isEqualTo(Role.USER);
    assertThat(user.get().getParentId()).isEqualTo(1L);

    ArgumentCaptor<String> headerCaptor = ArgumentCaptor.forClass(String.class);
    ArgumentCaptor<UserServiceClient.CreateUserRequest> requestCaptor =
        ArgumentCaptor.forClass(UserServiceClient.CreateUserRequest.class);
    verify(userServiceClient).createUser(headerCaptor.capture(), requestCaptor.capture());
    assertThat(headerCaptor.getValue()).isEqualTo("Bearer token");
    assertThat(requestCaptor.getValue().id()).isEqualTo(user.get().getId());
    assertThat(requestCaptor.getValue().email()).isEqualTo("alice@example.com");
    assertThat(requestCaptor.getValue().username()).isEqualTo("alice");
    assertThat(requestCaptor.getValue().firstName()).isEqualTo("Alice");
    assertThat(requestCaptor.getValue().lastName()).isEqualTo("Example");

    verify(emailSender)
        .sendVerificationEmail("alice@example.com", user.get().getEmailVerificationToken());
  }

  @Test
  void registerUserShouldRejectUserRole() throws Exception {
    token("USER", "1", "2");

    String body =
        """
        {"email":"alice@example.com","password":"Secret1234","firstName":"Alice","lastName":"Example","role":"USER","username":"alice"}
        """;

    mockMvc
        .perform(
            post("/auth/register-user")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isForbidden());

    verify(userServiceClient, never()).createUser(anyString(), any());
  }

  @Test
  void registerUserShouldRejectMissingToken() throws Exception {
    String body =
        """
        {"email":"alice@example.com","password":"Secret1234","firstName":"Alice","lastName":"Example","role":"USER","username":"alice"}
        """;

    mockMvc
        .perform(post("/auth/register-user").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void registerUserShouldRejectMissingUsername() throws Exception {
    token("OWNER", "1", "1");

    String body =
        """
        {"email":"alice@example.com","password":"Secret1234","firstName":"Alice","lastName":"Example","role":"USER"}
        """;

    mockMvc
        .perform(
            post("/auth/register-user")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());

    verify(userServiceClient, never()).createUser(anyString(), any());
  }

  @Test
  void updateAuthUserShouldPropagateToUserService() throws Exception {
    token("OWNER", "1", "1");
    User user = new User();
    user.setEmail("alice@example.com");
    user.setPasswordHash("hash");
    user.setUsername("alice");
    user.setRole(Role.USER);
    user.setParentId(1L);
    userRepository.save(user);

    String body =
        """
        {"email":"alice@example.org","username":"alice_updated"}
        """;

    mockMvc
        .perform(
            put("/auth/users/{id}", user.getId())
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isNoContent());

    Optional<User> updated = userRepository.findById(user.getId());
    assertThat(updated).isPresent();
    assertThat(updated.get().getEmail()).isEqualTo("alice@example.org");
    assertThat(updated.get().getUsername()).isEqualTo("alice_updated");

    ArgumentCaptor<Long> idCaptor = ArgumentCaptor.forClass(Long.class);
    ArgumentCaptor<EmailUsernameRequest> requestCaptor =
        ArgumentCaptor.forClass(EmailUsernameRequest.class);
    verify(userServiceClient).syncUser(anyString(), idCaptor.capture(), requestCaptor.capture());
    assertThat(idCaptor.getValue()).isEqualTo(user.getId());
    assertThat(requestCaptor.getValue().email()).isEqualTo("alice@example.org");
    assertThat(requestCaptor.getValue().username()).isEqualTo("alice_updated");
  }

  @Test
  void updateAuthUserShouldFailWhenUserServiceIsUnavailable() throws Exception {
    token("OWNER", "1", "1");
    doThrow(new RuntimeException("user-service down"))
        .when(userServiceClient)
        .syncUser(anyString(), anyLong(), any());
    User user = new User();
    user.setEmail("alice@example.com");
    user.setPasswordHash("hash");
    user.setUsername("alice");
    user.setRole(Role.USER);
    user.setParentId(1L);
    userRepository.save(user);

    String body =
        """
        {"email":"alice@example.org","username":"alice_updated"}
        """;

    mockMvc
        .perform(
            put("/auth/users/{id}", user.getId())
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isInternalServerError());

    verify(userServiceClient).syncUser(anyString(), anyLong(), any());

    assertThat(TestTransaction.isFlaggedForRollback()).isTrue();
  }

  @Test
  void syncAuthUserShouldUpdateAuthDbOnly() throws Exception {
    token("OWNER", "1", "1");
    User user = new User();
    user.setEmail("alice@example.com");
    user.setPasswordHash("hash");
    user.setUsername("alice");
    user.setRole(Role.USER);
    user.setParentId(1L);
    userRepository.save(user);

    String body =
        """
        {"email":"alice@example.org","username":"alice_updated"}
        """;

    mockMvc
        .perform(
            put("/auth/users/{id}/sync", user.getId())
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isNoContent());

    Optional<User> updated = userRepository.findById(user.getId());
    assertThat(updated).isPresent();
    assertThat(updated.get().getEmail()).isEqualTo("alice@example.org");
    assertThat(updated.get().getUsername()).isEqualTo("alice_updated");

    verify(userServiceClient, never()).syncUser(anyString(), anyLong(), any());
  }

  @Test
  void forgotPasswordShouldSendTempPasswordAndUpdateHashForExistingUser() throws Exception {
    User user = new User();
    user.setEmail("user@example.com");
    user.setPasswordHash("original-hash");
    user.setUsername("juser");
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
  void loginShouldIssueVerifiableRs256AccessToken() throws Exception {
    String signupBody =
        """
        {"email":"verify@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"verifyuser"}
        """;

    mockMvc
        .perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(signupBody))
        .andExpect(status().isOk());

    Optional<User> user = userRepository.findByEmail("verify@example.com");
    assertThat(user).isPresent();

    mockMvc
        .perform(
            post("/auth/verify-email")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + user.get().getEmailVerificationToken() + "\"}"))
        .andExpect(status().isNoContent());

    when(passwordService.verifyPassword("Secret1234", user.get().getPasswordHash()))
        .thenReturn(true);

    MvcResult result =
        mockMvc
            .perform(
                post("/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\":\"verify@example.com\",\"password\":\"Secret1234\"}"))
            .andExpect(status().isOk())
            .andReturn();

    String accessToken =
        JsonPath.parse(result.getResponse().getContentAsString()).read("$.accessToken");
    assertThat(accessToken).isNotBlank();

    SignedJWT parsed = SignedJWT.parse(accessToken);
    assertThat(parsed.verify(new RSASSAVerifier(testPublicKey))).isTrue();
    assertThat(parsed.getHeader().getAlgorithm()).isEqualTo(JWSAlgorithm.RS256);

    JWTClaimsSet claims = parsed.getJWTClaimsSet();
    assertThat(claims.getSubject()).isEqualTo(String.valueOf(user.get().getId()));
    assertThat(claims.getStringClaim("account_id")).isEqualTo(String.valueOf(user.get().getId()));
    assertThat(claims.getStringClaim("role")).isEqualTo("OWNER");
    assertThat(claims.getStringClaim("type")).isEqualTo("ACCOUNT");
    assertThat(claims.getIssueTime()).isNotNull();
    assertThat(claims.getExpirationTime()).isNotNull();
    assertThat(claims.getExpirationTime().getTime() - claims.getIssueTime().getTime())
        .isEqualTo(900 * 1000);
    assertThat(claims.getJWTID()).isNotNull();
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

    @Bean
    @Primary
    UserServiceClient userServiceClient() {
      return mock(UserServiceClient.class);
    }

    @Bean
    @Primary
    JwtDecoder mockJwtDecoder() {
      return mock(JwtDecoder.class);
    }
  }
}
