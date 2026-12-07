package com.taskwell.userservice.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.userservice.UserServiceApplication;
import com.taskwell.userservice.entity.Role;
import com.taskwell.userservice.entity.User;
import com.taskwell.userservice.security.AccountContext;
import com.taskwell.userservice.service.UserService;
import java.time.Instant;
import java.util.List;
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
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    classes = UserServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:usertest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=create-drop",
      "spring.main.allow-bean-definition-overriding=true"
    })
@AutoConfigureMockMvc
@Import(UserControllerTest.TestConfig.class)
class UserControllerTest {

  @Autowired private MockMvc mockMvc;

  @TestConfiguration
  static class TestConfig {
    @Bean
    @Primary
    UserService mockUserService() {
      return mock(UserService.class);
    }

    @Bean
    @Primary
    JwtDecoder mockJwtDecoder() {
      return mock(JwtDecoder.class);
    }
  }

  @Autowired private UserService userService;

  @Autowired private JwtDecoder jwtDecoder;

  private Jwt jwt(String role, String accountId, String subject, String type) {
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

  private void token(String role, String accountId, String subject, String type) {
    Jwt token = jwt(role, accountId, subject, type);
    when(jwtDecoder.decode(anyString())).thenReturn(token);
  }

  @BeforeEach
  void clearContext() {
    AccountContext.clear();
  }

  @Test
  void getUsersAsOwnerReturnsOk() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    when(userService.getUsers()).thenReturn(List.of());

    mockMvc
        .perform(get("/users").header("Authorization", "Bearer token"))
        .andExpect(status().isOk());
  }

  @Test
  void getUsersAsUserReturnsForbidden() throws Exception {
    token("USER", "1", "2", "USER");

    mockMvc
        .perform(get("/users").header("Authorization", "Bearer token"))
        .andExpect(status().isForbidden());
  }

  @Test
  void getUsersWithoutTokenReturnsUnauthorized() throws Exception {
    mockMvc.perform(get("/users")).andExpect(status().isUnauthorized());
  }

  @Test
  void invalidTokenReturnsUnauthorized() throws Exception {
    when(jwtDecoder.decode("bad-token")).thenThrow(new JwtException("invalid"));

    mockMvc
        .perform(get("/users").header("Authorization", "Bearer bad-token"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void createUserAsOwnerReturnsOk() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    User user = new User();
    user.setId(1L);
    user.setEmail("alice@example.com");
    when(userService.createUser(
            anyString(), anyString(), anyString(), anyString(), any(Role.class)))
        .thenReturn(user);

    String body =
        """
        {"email":"alice@example.com","password":"password","firstName":"Alice","lastName":"Example"}
        """;

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.email").value("alice@example.com"));
  }

  @Test
  void createUserAsUserReturnsForbidden() throws Exception {
    token("USER", "1", "2", "USER");

    String body =
        """
        {"email":"alice@example.com","password":"password","firstName":"Alice","lastName":"Example"}
        """;

    mockMvc
        .perform(
            post("/users")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isForbidden());
  }

  @Test
  void changeRoleAsOwnerReturnsOk() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    User user = new User();
    user.setId(5L);
    user.setParentId(1L);
    user.setRole(Role.ADMIN);
    when(userService.changeRole(eq(5L), any(Role.class))).thenReturn(user);

    String body =
        """
        {"role":"ADMIN"}
        """;

    mockMvc
        .perform(
            patch("/users/5/role")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isOk());
  }

  @Test
  void changeRoleAsUserReturnsForbidden() throws Exception {
    token("USER", "1", "2", "USER");

    String body =
        """
        {"role":"ADMIN"}
        """;

    mockMvc
        .perform(
            patch("/users/5/role")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isForbidden());
  }

  @Test
  void deleteUserAsOwnerReturnsNoContent() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    doNothing().when(userService).deleteUser(anyLong());

    mockMvc
        .perform(delete("/users/5").header("Authorization", "Bearer token"))
        .andExpect(status().isNoContent());
  }

  @Test
  void deleteUserAsUserReturnsForbidden() throws Exception {
    token("USER", "1", "2", "USER");

    mockMvc
        .perform(delete("/users/5").header("Authorization", "Bearer token"))
        .andExpect(status().isForbidden());
  }

  @Test
  void hideUserAsOwnerReturnsOk() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    User user = new User();
    user.setId(5L);
    user.setParentId(1L);
    when(userService.hideUser(eq(5L), any(Boolean.class))).thenReturn(user);

    String body =
        """
        {"hidden":true}
        """;

    mockMvc
        .perform(
            patch("/users/5/hide")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isOk());
  }

  @Test
  void deactivateAccountAsOwnerReturnsNoContent() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    doNothing().when(userService).deactivateAccount();

    mockMvc
        .perform(delete("/users/account").header("Authorization", "Bearer token"))
        .andExpect(status().isNoContent());
  }

  @Test
  void deactivateAccountAsUserReturnsForbidden() throws Exception {
    token("USER", "1", "2", "USER");

    mockMvc
        .perform(delete("/users/account").header("Authorization", "Bearer token"))
        .andExpect(status().isForbidden());
  }

  @Test
  void accountContextIsClearedAfterRequest() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    when(userService.getUsers()).thenReturn(List.of());

    mockMvc
        .perform(get("/users").header("Authorization", "Bearer token"))
        .andExpect(status().isOk());

    assertThat(AccountContext.isAuthenticated()).isFalse();
    assertThat(AccountContext.getAccountIdOrNull()).isNull();
  }
}
