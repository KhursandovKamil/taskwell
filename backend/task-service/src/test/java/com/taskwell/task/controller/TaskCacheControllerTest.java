package com.taskwell.task.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.kafka.TaskEventProducer;
import com.taskwell.task.repository.TaskRepository;
import com.taskwell.task.security.JwtTestContextInitializer;
import com.taskwell.task.security.JwtTestKeys;
import com.taskwell.task.test.MigrationUtil;
import java.security.KeyPair;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(
    classes = TaskServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class TaskCacheControllerTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private TaskRepository taskRepository;
  @MockitoBean private StringRedisTemplate redisTemplate;
  @MockitoBean private TaskEventProducer taskEventProducer;

  private final Map<String, String> redis = new ConcurrentHashMap<>();
  private final AtomicBoolean pendingConcurrentChange = new AtomicBoolean();
  private Callable<ResultActions> concurrentChange;
  private Long taskId;
  private String cacheKey;

  @BeforeEach
  void setUp() throws Exception {
    redis.clear();
    pendingConcurrentChange.set(false);
    ValueOperations<String, String> valueOperations = mock();
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    when(valueOperations.get(anyString()))
        .thenAnswer(invocation -> redis.get(invocation.<String>getArgument(0)));
    when(valueOperations.setIfAbsent(anyString(), anyString(), any(Duration.class)))
        .thenAnswer(invocation -> {
          applyPendingConcurrentChange();
          return redis.putIfAbsent(invocation.getArgument(0), invocation.getArgument(1)) == null;
        });
    doAnswer(
            invocation -> {
              redis.put(invocation.getArgument(0), invocation.getArgument(1));
              return null;
            })
        .when(valueOperations)
        .set(anyString(), anyString(), any(Duration.class));

    jdbcTemplate.execute("DROP TABLE IF EXISTS checklist_items");
    jdbcTemplate.execute("DROP TABLE IF EXISTS tasks");
    jdbcTemplate.execute("DROP TABLE IF EXISTS audit_log");
    jdbcTemplate.execute("DROP TABLE IF EXISTS users");
    jdbcTemplate.execute("CREATE TABLE users (id BIGINT PRIMARY KEY)");
    MigrationUtil.apply(jdbcTemplate, "V1__create_tasks_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_checklist_items_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V3__create_audit_log_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V4__add_is_deleted_to_tasks_table.sql");
    jdbcTemplate.update("INSERT INTO users (id) VALUES (10)");

    Task task = new Task();
    task.setName("Task A");
    task.setStatus("TODO");
    task.setAccountId(1L);
    task.setAssigneeId(10L);
    ChecklistItem item = new ChecklistItem();
    item.setTitle("item");
    item.setTask(task);
    task.setChecklistItems(List.of(item));
    taskId = taskRepository.save(task).getId();
    cacheKey = "task:" + taskId;
  }

  @Test
  void getStoresTaskInCacheOnMiss() throws Exception {
    getTask(1L).andExpect(status().isOk());

    assertThat(redis.get(cacheKey)).contains("Task A", "item");
  }

  @Test
  void getServesCachedTaskWithoutReadingDatabase() throws Exception {
    getTask(1L).andExpect(status().isOk());
    jdbcTemplate.update("UPDATE tasks SET name = 'Changed in database'");

    getTask(1L)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("Task A"))
        .andExpect(jsonPath("$.checklistItems[0].title").value("item"));
  }

  @Test
  void getRejectsCachedTaskForAnotherAccount() throws Exception {
    getTask(1L).andExpect(status().isOk());

    getTask(2L).andExpect(status().isForbidden());
  }

  @Test
  void getDoesNotCacheUnknownTask() throws Exception {
    mockMvc
        .perform(get("/api/tasks/{id}", 999999L).header("Authorization", bearerToken(1L)))
        .andExpect(status().isNotFound());

    assertThat(redis).isEmpty();
  }

  @Test
  void updateRemovesCachedTaskAndNextGetReturnsNewState() throws Exception {
    getTask(1L).andExpect(status().isOk());

    mockMvc
        .perform(
            put("/api/tasks/{id}", taskId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Updated\",\"status\":\"DONE\"}")
                .header("Authorization", bearerToken(1L)))
        .andExpect(status().isOk());

    assertThat(redis).containsEntry(cacheKey, "evicted");
    getTask(1L).andExpect(jsonPath("$.name").value("Updated"));
  }

  @Test
  void deleteRemovesCachedTaskAndNextGetReturnsNotFound() throws Exception {
    getTask(1L).andExpect(status().isOk());

    mockMvc
        .perform(delete("/api/tasks/{id}", taskId).header("Authorization", bearerToken(1L)))
        .andExpect(status().isNoContent());

    assertThat(redis).containsEntry(cacheKey, "evicted");
    getTask(1L).andExpect(status().isNotFound());
  }

  @Test
  void getOverlappingDeleteDoesNotCacheDeletedTask() throws Exception {
    changeTaskBeforeNextCachePut(() ->
        mockMvc
            .perform(delete("/api/tasks/{id}", taskId).header("Authorization", bearerToken(1L)))
            .andExpect(status().isNoContent()));

    getTask(1L).andExpect(status().isOk());

    assertThat(redis).containsEntry(cacheKey, "evicted");
    getTask(1L).andExpect(status().isNotFound());
  }

  @Test
  void getOverlappingUpdateDoesNotCachePreviousVersion() throws Exception {
    changeTaskBeforeNextCachePut(() ->
        mockMvc
            .perform(
                put("/api/tasks/{id}", taskId)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"name\":\"Updated\",\"status\":\"DONE\"}")
                    .header("Authorization", bearerToken(1L)))
            .andExpect(status().isOk()));

    getTask(1L).andExpect(jsonPath("$.name").value("Task A"));

    assertThat(redis).containsEntry(cacheKey, "evicted");
    getTask(1L).andExpect(jsonPath("$.name").value("Updated"));
  }

  private void changeTaskBeforeNextCachePut(Callable<ResultActions> change) {
    concurrentChange = change;
    pendingConcurrentChange.set(true);
  }

  private void applyPendingConcurrentChange() throws Exception {
    if (!pendingConcurrentChange.compareAndSet(true, false)) {
      return;
    }
    CompletableFuture<Void> change = new CompletableFuture<>();
    Thread.ofVirtual()
        .start(() -> {
          try {
            concurrentChange.call();
            change.complete(null);
          } catch (Throwable e) {
            change.completeExceptionally(e);
          }
        });
    change.get(10, TimeUnit.SECONDS);
  }

  private ResultActions getTask(Long accountId) throws Exception {
    return mockMvc.perform(
        get("/api/tasks/{id}", taskId).header("Authorization", bearerToken(accountId)));
  }

  private String bearerToken(Long accountId) throws Exception {
    KeyPair keyPair = JwtTestContextInitializer.getTestKeyPair();
    return "Bearer "
        + JwtTestKeys.signJwt(
            keyPair, "subject-" + accountId, String.valueOf(accountId), "OWNER", "USER", 900);
  }
}
