package com.taskwell.userservice.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.userservice.UserServiceApplication;
import com.taskwell.userservice.entity.Task;
import com.taskwell.userservice.security.AccountContext;
import com.taskwell.userservice.service.TaskService;
import jakarta.persistence.EntityNotFoundException;
import java.time.Instant;
import java.time.LocalDateTime;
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
@Import(TaskControllerTest.TestConfig.class)
class TaskControllerTest {

  @Autowired private MockMvc mockMvc;

  @TestConfiguration
  static class TestConfig {
    @Bean
    @Primary
    TaskService mockTaskService() {
      return mock(TaskService.class);
    }

    @Bean
    @Primary
    JwtDecoder mockJwtDecoder() {
      return mock(JwtDecoder.class);
    }
  }

  @Autowired private TaskService taskService;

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

  private Task task(Long id, Long accountId) {
    Task task = new Task();
    task.setId(id);
    task.setAccountId(accountId);
    task.setName("task");
    task.setStatus("TODO");
    task.setCreatedOn(LocalDateTime.now());
    task.setUpdatedOn(LocalDateTime.now());
    return task;
  }

  @BeforeEach
  void clearContext() {
    AccountContext.clear();
  }

  @Test
  void getTasksAsOwnerReturnsOk() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    when(taskService.getTasks()).thenReturn(List.of());

    mockMvc
        .perform(get("/tasks").header("Authorization", "Bearer token"))
        .andExpect(status().isOk());
  }

  @Test
  void getTasksAsUserReturnsOk() throws Exception {
    token("USER", "1", "2", "USER");
    when(taskService.getTasks()).thenReturn(List.of());

    mockMvc
        .perform(get("/tasks").header("Authorization", "Bearer token"))
        .andExpect(status().isOk());
  }

  @Test
  void getTasksWithoutTokenReturnsUnauthorized() throws Exception {
    mockMvc.perform(get("/tasks")).andExpect(status().isUnauthorized());
  }

  @Test
  void invalidTokenReturnsUnauthorized() throws Exception {
    when(jwtDecoder.decode("bad-token")).thenThrow(new JwtException("invalid"));

    mockMvc
        .perform(get("/tasks").header("Authorization", "Bearer bad-token"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void createTaskAsUserReturnsOk() throws Exception {
    token("USER", "1", "2", "USER");
    Task created = task(1L, 1L);
    when(taskService.createTask(anyString(), anyString(), anyString(), isNull()))
        .thenReturn(created);

    String body =
        """
        {"name":"task","description":"desc","status":"TODO","assigneeId":null}
        """;

    mockMvc
        .perform(
            post("/tasks")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("task"));
  }

  @Test
  void getTaskInOwnAccountReturnsOk() throws Exception {
    token("USER", "1", "2", "USER");
    when(taskService.getTask(eq(7L))).thenReturn(task(7L, 1L));

    mockMvc
        .perform(get("/tasks/7").header("Authorization", "Bearer token"))
        .andExpect(status().isOk());
  }

  @Test
  void getTaskInOtherAccountReturnsNotFound() throws Exception {
    token("USER", "1", "2", "USER");
    when(taskService.getTask(eq(7L))).thenThrow(new EntityNotFoundException("Task not found"));

    mockMvc
        .perform(get("/tasks/7").header("Authorization", "Bearer token"))
        .andExpect(status().isNotFound());
  }

  @Test
  void assignTaskReturnsOk() throws Exception {
    token("OWNER", "1", "1", "ACCOUNT");
    when(taskService.assignTask(eq(7L), any(Long.class))).thenReturn(task(7L, 1L));

    String body =
        """
        {"assigneeId":5}
        """;

    mockMvc
        .perform(
            patch("/tasks/7/assign")
                .header("Authorization", "Bearer token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isOk());
  }
}
