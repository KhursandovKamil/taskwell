package com.taskwell.userservice.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.common.dto.EmailUsernameRequest;
import com.taskwell.userservice.UserServiceApplication;
import com.taskwell.userservice.client.AuthServiceClient;
import com.taskwell.userservice.repository.UserRepository;
import com.taskwell.userservice.security.JwtTestContextInitializer;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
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
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    classes = UserServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:usercrudtest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=create-drop",
      "spring.flyway.enabled=false"
    })
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
@AutoConfigureMockMvc
@Import(UserControllerCrudTest.TestConfig.class)
class UserControllerCrudTest {

  @Autowired private MockMvc mockMvc;

  @Autowired private UserRepository userRepository;

  @Autowired private JdbcTemplate jdbcTemplate;

  @Autowired private JwtDecoder jwtDecoder;

  @Autowired private AuthServiceClient authServiceClient;

  @BeforeEach
  void setUp() {
    userRepository.deleteAll();
    reset(authServiceClient);
  }

  private void token(String role, String accountId, String subject, String type) {
    Jwt jwt = mockJwt(role, accountId, subject, type);
    when(jwtDecoder.decode(anyString())).thenReturn(jwt);
  }

  private Jwt mockJwt(String role, String accountId, String subject, String type) {
    Jwt jwt = mock(Jwt.class);
    when(jwt.getClaims())
        .thenReturn(Map.of("role", role, "account_id", accountId, "sub", subject, "type", type));
    when(jwt.getSubject()).thenReturn(subject);
    when(jwt.getTokenValue()).thenReturn("token");
    Instant now = Instant.now();
    when(jwt.getIssuedAt()).thenReturn(now);
    when(jwt.getExpiresAt()).thenReturn(now.plusSeconds(900));
    when(jwt.getHeaders()).thenReturn(Map.of("alg", "RS256", "typ", "JWT"));
    return jwt;
  }

  private String createUserJson(
      Long id, String email, String username, String firstName, String lastName) {
    return """
    {"id":%d,"email":"%s","username":"%s","firstName":"%s","lastName":"%s"}
    """
        .formatted(id, email, username, firstName, lastName);
  }

  @Test
  void createUser_WithCallerSuppliedId_CreatesRow() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.email").value("alice@example.com"))
        .andExpect(jsonPath("$.username").value("alice"))
        .andExpect(jsonPath("$.firstName").value("Alice"))
        .andExpect(jsonPath("$.lastName").value("Example"))
        .andExpect(jsonPath("$.isHidden").value(false))
        .andExpect(jsonPath("$.isDeleted").value(false));
  }

  @Test
  void createUser_DuplicateEmail_Rejected() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(11L, "alice@example.com", "alice2", "Bob", "Example")))
        .andExpect(status().isBadRequest());
  }

  @Test
  void createUser_DuplicateUsername_Rejected() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(11L, "bob@example.com", "alice", "Bob", "Example")))
        .andExpect(status().isBadRequest());
  }

  @Test
  void getUsers_ExcludesSoftDeletedUsers() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(11L, "bob@example.com", "bob", "Bob", "Example")))
        .andExpect(status().isCreated());

    mockMvc
        .perform(delete("/users/10").header("Authorization", "Bearer token"))
        .andExpect(status().isNoContent());

    mockMvc
        .perform(get("/users").header("Authorization", "Bearer token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$").isArray())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].id").value(11))
        .andExpect(jsonPath("$[0].email").value("bob@example.com"))
        .andExpect(jsonPath("$[0].isDeleted").value(false));
  }

  @Test
  void getUserById_ReturnsSingleUser() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    mockMvc
        .perform(get("/users/10").header("Authorization", "Bearer token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.email").value("alice@example.com"))
        .andExpect(jsonPath("$.username").value("alice"))
        .andExpect(jsonPath("$.firstName").value("Alice"))
        .andExpect(jsonPath("$.lastName").value("Example"));
  }

  @Test
  void getUserById_DeletedUser_ReturnsNotFound() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    mockMvc
        .perform(delete("/users/10").header("Authorization", "Bearer token"))
        .andExpect(status().isNoContent());

    mockMvc
        .perform(get("/users/10").header("Authorization", "Bearer token"))
        .andExpect(status().isNotFound());
  }

  @Test
  void updateUser_UpdatesAllowedFields() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    String updateBody =
        """
        {"firstName":"Alicia","lastName":"Updated","surname":"Middle","username":"alicia","email":"alicia@example.com","isHidden":true}
        """;

    mockMvc
        .perform(
            put("/users/10")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateBody))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.firstName").value("Alicia"))
        .andExpect(jsonPath("$.lastName").value("Updated"))
        .andExpect(jsonPath("$.surname").value("Middle"))
        .andExpect(jsonPath("$.username").value("alicia"))
        .andExpect(jsonPath("$.email").value("alicia@example.com"))
        .andExpect(jsonPath("$.isHidden").value(true));
  }

  @Test
  void deleteUser_MarksIsDeletedWithoutRemovingRow() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    mockMvc
        .perform(delete("/users/10").header("Authorization", "Bearer token"))
        .andExpect(status().isNoContent());

    Integer count =
        jdbcTemplate.queryForObject("SELECT COUNT(*) FROM users WHERE id = 10", Integer.class);
    org.assertj.core.api.Assertions.assertThat(count).isEqualTo(1);

    Integer deletedFlag =
        jdbcTemplate.queryForObject("SELECT is_deleted FROM users WHERE id = 10", Integer.class);
    org.assertj.core.api.Assertions.assertThat(deletedFlag).isEqualTo(1);
  }

  @Test
  void updateUserPropagatesEmailAndUsernameToAuthServiceBeforeWritingLocally() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    String updateBody =
        """
        {"firstName":"Alicia","lastName":"Updated","surname":"Middle","username":"alicia","email":"alicia@example.com","isHidden":true}
        """;

    mockMvc
        .perform(
            put("/users/10")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateBody))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.email").value("alicia@example.com"))
        .andExpect(jsonPath("$.username").value("alicia"));

    verify(authServiceClient)
        .syncUser("Bearer token", 10L, new EmailUsernameRequest("alicia@example.com", "alicia"));

    String email =
        jdbcTemplate.queryForObject("SELECT email FROM users WHERE id = 10", String.class);
    String username =
        jdbcTemplate.queryForObject("SELECT username FROM users WHERE id = 10", String.class);
    org.assertj.core.api.Assertions.assertThat(email).isEqualTo("alicia@example.com");
    org.assertj.core.api.Assertions.assertThat(username).isEqualTo("alicia");
  }

  @Test
  void updateUserAbortsLocalUpdateWhenAuthServiceFails() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    doThrow(new RuntimeException("auth-service down"))
        .when(authServiceClient)
        .syncUser(anyString(), anyLong(), any());

    String updateBody =
        """
        {"firstName":"Alicia","lastName":"Updated","surname":"Middle","username":"alicia","email":"alicia@example.com","isHidden":true}
        """;

    mockMvc
        .perform(
            put("/users/10")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateBody))
        .andExpect(status().isInternalServerError());

    String email =
        jdbcTemplate.queryForObject("SELECT email FROM users WHERE id = 10", String.class);
    org.assertj.core.api.Assertions.assertThat(email).isEqualTo("alice@example.com");
  }

  @Test
  void syncUserUpdatesEmailAndUsernameInUsersDb() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(createUserJson(10L, "alice@example.com", "alice", "Alice", "Example")))
        .andExpect(status().isCreated());

    String body =
        """
        {"email":"alicia@example.com","username":"alicia"}
        """;

    mockMvc
        .perform(
            put("/users/10/sync")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isNoContent());

    String email =
        jdbcTemplate.queryForObject("SELECT email FROM users WHERE id = 10", String.class);
    String username =
        jdbcTemplate.queryForObject("SELECT username FROM users WHERE id = 10", String.class);
    org.assertj.core.api.Assertions.assertThat(email).isEqualTo("alicia@example.com");
    org.assertj.core.api.Assertions.assertThat(username).isEqualTo("alicia");
  }

  @Test
  void syncUserForUnknownUserReturnsNotFound() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    String body =
        """
        {"email":"nobody@example.com","username":"nobody"}
        """;

    mockMvc
        .perform(
            put("/users/999/sync")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isNotFound());
  }

  @TestConfiguration
  static class TestConfig {
    @Bean
    @Primary
    JwtDecoder mockJwtDecoder() {
      return mock(JwtDecoder.class);
    }

    @Bean
    @Primary
    AuthServiceClient mockAuthServiceClient() {
      return mock(AuthServiceClient.class);
    }
  }
}
