package com.taskwell.userservice.controller;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.userservice.UserServiceApplication;
import com.taskwell.userservice.client.AuthServiceClient;
import com.taskwell.userservice.repository.ProfileRepository;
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
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    classes = UserServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:userprofiletest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=create-drop",
      "spring.flyway.enabled=false"
    })
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
@AutoConfigureMockMvc
@Import(ProfileControllerTest.TestConfig.class)
class ProfileControllerTest {

  @Autowired private MockMvc mockMvc;

  @Autowired private AuthServiceClient authServiceClient;

  @Autowired private JwtDecoder jwtDecoder;

  @Autowired private UserRepository userRepository;

  @Autowired private ProfileRepository profileRepository;

  @BeforeEach
  void setUp() {
    profileRepository.deleteAll();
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

  private Long createUser(Long id, String email, String username, String firstName, String lastName)
      throws Exception {
    String body =
        """
        {"id":%d,"email":"%s","username":"%s","firstName":"%s","lastName":"%s"}
        """
            .formatted(id, email, username, firstName, lastName);
    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isCreated());
    return id;
  }

  private void saveProfileAs(
      String role, String accountId, String subject, Long userId, String body) throws Exception {
    token(role, accountId, subject, "USER");
    mockMvc
        .perform(
            post("/users/{id}/profile", userId)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isOk());
  }

  private String fullProfileJson() {
    return """
    {"phone":"+15550100","address":"Main St 1","countryCode":"US","city":"Springfield","linkedinUrl":"https://linkedin.com/in/alice","facebookUrl":"https://facebook.com/alice","website":"https://alice.example.com","bio":"Hello world"}
    """;
  }

  @Test
  void getProfile_WhenNoProfileExists_ReturnsNotFound() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");

    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isNotFound());
  }

  @Test
  void getProfile_OwnerCanAccessAnyProfile() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");
    saveProfileAs("OWNER", "1", "1", 10L, fullProfileJson());

    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550100"))
        .andExpect(jsonPath("$.address").value("Main St 1"))
        .andExpect(jsonPath("$.countryCode").value("US"))
        .andExpect(jsonPath("$.city").value("Springfield"))
        .andExpect(jsonPath("$.linkedinUrl").value("https://linkedin.com/in/alice"))
        .andExpect(jsonPath("$.facebookUrl").value("https://facebook.com/alice"))
        .andExpect(jsonPath("$.website").value("https://alice.example.com"))
        .andExpect(jsonPath("$.bio").value("Hello world"));
  }

  @Test
  void getProfile_UserCanAccessOwnProfile() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");
    saveProfileAs("USER", "1", "10", 10L, fullProfileJson());

    token("USER", "1", "10", "USER");
    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550100"));
  }

  @Test
  void getProfile_UserCannotAccessAnotherUsersProfile() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");
    saveProfileAs("OWNER", "1", "1", 10L, fullProfileJson());

    token("USER", "1", "11", "USER");
    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isForbidden());
  }

  @Test
  void saveProfile_FirstSave_CreatesProfileRow() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");

    mockMvc
        .perform(
            post("/users/{id}/profile", 10L)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(fullProfileJson()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550100"))
        .andExpect(jsonPath("$.address").value("Main St 1"))
        .andExpect(jsonPath("$.countryCode").value("US"))
        .andExpect(jsonPath("$.city").value("Springfield"))
        .andExpect(jsonPath("$.linkedinUrl").value("https://linkedin.com/in/alice"))
        .andExpect(jsonPath("$.facebookUrl").value("https://facebook.com/alice"))
        .andExpect(jsonPath("$.website").value("https://alice.example.com"))
        .andExpect(jsonPath("$.bio").value("Hello world"));

    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550100"));
  }

  @Test
  void saveProfile_SecondSave_UpdatesSameRowWithoutDuplicates() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");

    mockMvc
        .perform(
            post("/users/{id}/profile", 10L)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"phone\":\"+15550100\",\"address\":\"Main St 1\",\"city\":\"Springfield\"}"))
        .andExpect(status().isOk());

    mockMvc
        .perform(
            post("/users/{id}/profile", 10L)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"phone\":\"+15550200\",\"address\":\"\",\"city\":\"Shelbyville\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550200"))
        .andExpect(jsonPath("$.city").value("Shelbyville"));

    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550200"))
        .andExpect(jsonPath("$.city").value("Shelbyville"));
  }

  @Test
  void saveProfile_OptionalFieldsLeftBlank_ReturnsOk() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");

    mockMvc
        .perform(
            post("/users/{id}/profile", 10L)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"phone\":\"+15550100\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550100"))
        .andExpect(jsonPath("$.address").isEmpty())
        .andExpect(jsonPath("$.city").isEmpty());

    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550100"))
        .andExpect(jsonPath("$.address").isEmpty());
  }

  @Test
  void saveProfile_MissingPhone_ReturnsBadRequest() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");

    mockMvc
        .perform(
            post("/users/{id}/profile", 10L)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"address\":\"Main St 1\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors.[0].field").value("phone"))
        .andExpect(jsonPath("$.fieldErrors.[0].message").value("phone is required"));

    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isNotFound());
  }

  @Test
  void getProfile_WhenProfileExists_ReturnsProfile() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");

    mockMvc
        .perform(
            post("/users/{id}/profile", 10L)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"phone\":\"+15550100\",\"address\":\"Main St 1\",\"city\":\"Springfield\"}"))
        .andExpect(status().isOk());

    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550100"))
        .andExpect(jsonPath("$.address").value("Main St 1"))
        .andExpect(jsonPath("$.city").value("Springfield"));
  }

  @Test
  void createUser_DoesNotCreateProfileRow() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");

    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isNotFound());
  }

  @Test
  void saveProfile_UnknownUser_ReturnsNotFound() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");

    mockMvc
        .perform(
            post("/users/{id}/profile", 999L)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"phone\":\"+15550100\",\"address\":\"Main St 1\",\"city\":\"Springfield\"}"))
        .andExpect(status().isNotFound());
  }

  @Test
  void saveProfile_WithPut_ReturnsOkAndUpdatesRow() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    createUser(10L, "alice@example.com", "alice", "Alice", "Example");

    mockMvc
        .perform(
            put("/users/{id}/profile", 10L)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"phone\":\"+15550100\",\"address\":\"Main St 1\",\"city\":\"Springfield\"}"))
        .andExpect(status().isOk());

    mockMvc
        .perform(
            put("/users/{id}/profile", 10L)
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"phone\":\"+15550200\",\"address\":\"Main St 1\",\"city\":\"Shelbyville\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550200"));

    mockMvc
        .perform(get("/users/{id}/profile", 10L).header("Authorization", "Bearer token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(10))
        .andExpect(jsonPath("$.phone").value("+15550200"));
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
