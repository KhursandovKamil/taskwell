package com.taskwell.task.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.endsWith;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.kafka.TaskEventProducer;
import com.taskwell.task.security.JwtTestContextInitializer;
import com.taskwell.task.security.JwtTestKeys;
import com.taskwell.task.service.TaskExportService;
import com.taskwell.task.test.MigrationUtil;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(
    classes = TaskServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@ExtendWith(OutputCaptureExtension.class)
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class TaskExportFailureControllerTest {

  private static final String ALL = "{\"mode\":\"ALL\"}";
  private static final int RUNNING_AND_WAITING_JOBS = 104;

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;

  @MockitoSpyBean private TaskExportService taskExportService;
  @MockitoBean private StringRedisTemplate redisTemplate;
  @MockitoBean private TaskEventProducer taskEventProducer;

  private final Map<String, String> redis = new ConcurrentHashMap<>();
  private final Map<String, Duration> timesToLive = new ConcurrentHashMap<>();

  private ValueOperations<String, String> valueOperations;

  @BeforeEach
  void setUp() throws Exception {
    redis.clear();
    timesToLive.clear();

    valueOperations = mock();

    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    when(valueOperations.get(anyString()))
        .thenAnswer(invocation -> redis.get(invocation.<String>getArgument(0)));
    doAnswer(
            invocation -> {
              timesToLive.put(invocation.getArgument(0), invocation.getArgument(2));
              redis.put(invocation.getArgument(0), invocation.getArgument(1));

              return null;
            })
        .when(valueOperations)
        .set(anyString(), anyString(), any(Duration.class));
    when(redisTemplate.delete(anyString()))
        .thenAnswer(invocation -> redis.remove(invocation.<String>getArgument(0)) != null);

    jdbcTemplate.execute("DROP TABLE IF EXISTS checklist_items");
    jdbcTemplate.execute("DROP TABLE IF EXISTS tasks");
    jdbcTemplate.execute("DROP TABLE IF EXISTS audit_log");
    jdbcTemplate.execute("DROP TABLE IF EXISTS users");
    jdbcTemplate.execute("CREATE TABLE users (id BIGINT PRIMARY KEY)");
    MigrationUtil.apply(jdbcTemplate, "V1__create_tasks_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_checklist_items_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V3__create_audit_log_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V4__add_is_deleted_to_tasks_table.sql");
  }

  @ParameterizedTest
  @MethodSource("breakages")
  void reportsFailedWithoutDataOrFileWhenTheFileCannotBeProduced(Throwable breakage)
      throws Exception {
    doThrow(breakage).when(taskExportService).produce(any(), any());

    String token = accountToken();
    String jobId = start(token);

    assertThat(awaitFinished(token, jobId)).isEqualTo(failedBody(jobId));
    file(token, jobId).andExpect(status().isNotFound());
  }

  @Test
  void reportsFailedWhenTheFileCannotBeStored() throws Exception {
    doThrow(new QueryTimeoutException("Redis command timed out"))
        .when(valueOperations)
        .set(endsWith(":file"), anyString(), any(Duration.class));

    String token = accountToken();
    String jobId = start(token);

    assertThat(awaitFinished(token, jobId)).isEqualTo(failedBody(jobId));
    file(token, jobId).andExpect(status().isNotFound());
  }

  @Test
  void dropsAnAlreadyStoredFileWhenTheJobCannotBeMarkedDone() throws Exception {
    doThrow(new QueryTimeoutException("Redis command timed out"))
        .when(valueOperations)
        .set(anyString(), contains("\"done\""), any(Duration.class));

    String token = accountToken();
    String jobId = start(token);

    assertThat(awaitFinished(token, jobId)).isEqualTo(failedBody(jobId));
    assertThat(redis).containsOnlyKeys("job:" + jobId);
  }

  @Test
  void logsInsteadOfCrashingTheWorkerWhenTheFailureCannotBeRecorded(CapturedOutput output)
      throws Exception {
    doThrow(new IllegalStateException("boom")).when(taskExportService).produce(any(), any());
    doThrow(new IllegalStateException("Connection factory is stopped"))
        .when(valueOperations)
        .set(anyString(), contains("\"failed\""), any(Duration.class));

    String jobId = start(accountToken());

    awaitOutput(output, "Could not mark job with id=%s as failed".formatted(jobId));
  }

  @Test
  void keepsAFailedJobForTenMinutesThenReturnsNotFound() throws Exception {
    doThrow(new IllegalStateException("boom")).when(taskExportService).produce(any(), any());

    String token = accountToken();
    String jobId = start(token);

    awaitFinished(token, jobId);

    assertThat(timesToLive).containsExactly(Map.entry("job:" + jobId, Duration.ofMinutes(10)));

    redis.clear();

    statusOf(token, jobId).andExpect(status().isNotFound());
    file(token, jobId).andExpect(status().isNotFound());
  }

  @Test
  void refusesAJobWithServiceUnavailableWhenTheQueueIsFullAndLeavesNoJobBehind() throws Exception {
    CountDownLatch release = new CountDownLatch(1);

    blockJobsUntil(release);

    String token = accountToken();
    List<String> jobIds = new ArrayList<>();

    try {
      for (int accepted = 0; accepted < RUNNING_AND_WAITING_JOBS; accepted++) {
        jobIds.add(start(token));
      }

      startRequest(token)
          .andExpect(status().isServiceUnavailable())
          .andExpect(jsonPath("$.status").value(503))
          .andExpect(jsonPath("$.message").value("Job cannot be accepted"))
          .andExpect(jsonPath("$.jobId").doesNotExist());

      assertThat(redis).containsOnlyKeys(jobIds.stream().map(jobId -> "job:" + jobId).toList());
    } finally {
      release.countDown();
    }

    for (String jobId : jobIds) {
      awaitFinished(token, jobId);
    }
  }

  @Test
  void refusesAJobWithServiceUnavailableWhenItsStateCannotBeWritten() throws Exception {
    doThrow(new RedisConnectionFailureException("Redis is down"))
        .when(valueOperations)
        .set(anyString(), anyString(), any(Duration.class));

    startRequest(accountToken())
        .andExpect(status().isServiceUnavailable())
        .andExpect(jsonPath("$.jobId").doesNotExist());

    assertThat(redis).isEmpty();
  }

  @Test
  void leavesNoJobBehindWhenAWriteTimesOutAfterReachingRedis() throws Exception {
    doAnswer(
            invocation -> {
              redis.put(invocation.getArgument(0), invocation.getArgument(1));

              throw new QueryTimeoutException("Redis command timed out");
            })
        .when(valueOperations)
        .set(anyString(), anyString(), any(Duration.class));

    startRequest(accountToken()).andExpect(status().isServiceUnavailable());

    assertThat(redis).isEmpty();
  }

  @Test
  void stillRefusesTheJobWhenItsStateCanBeNeitherWrittenNorDeleted() throws Exception {
    doThrow(new RedisConnectionFailureException("Redis is down"))
        .when(valueOperations)
        .set(anyString(), anyString(), any(Duration.class));
    doThrow(new RedisConnectionFailureException("Redis is down"))
        .when(redisTemplate)
        .delete(anyString());

    startRequest(accountToken())
        .andExpect(status().isServiceUnavailable())
        .andExpect(jsonPath("$.jobId").doesNotExist());
  }

  @Test
  void keepsAnUnfinishedJobForADaySoItCannotExpireWhileItWaitsOrRuns() throws Exception {
    CountDownLatch release = new CountDownLatch(1);

    blockJobsUntil(release);

    String token = accountToken();
    String jobId = start(token);

    try {
      assertThat(timesToLive).containsExactly(Map.entry("job:" + jobId, Duration.ofDays(1)));
    } finally {
      release.countDown();
    }

    awaitFinished(token, jobId);
  }

  static Stream<Throwable> breakages() {
    return Stream.of(new IllegalStateException("boom"), new OutOfMemoryError("heap"));
  }

  private void blockJobsUntil(CountDownLatch release) {
    doAnswer(
            invocation -> {
              release.await(30, TimeUnit.SECONDS);

              return invocation.callRealMethod();
            })
        .when(taskExportService)
        .produce(any(), any());
  }

  private String failedBody(String jobId) {
    return "{\"jobId\":\"%s\",\"status\":\"failed\",\"data\":null,\"error\":null}".formatted(jobId);
  }

  private String start(String token) throws Exception {
    String body =
        startRequest(token)
            .andExpect(status().isAccepted())
            .andReturn()
            .getResponse()
            .getContentAsString();

    return JsonPath.read(body, "$.jobId");
  }

  private ResultActions startRequest(String token) throws Exception {
    return mockMvc.perform(
        post("/api/tasks/queue/export")
            .header("Authorization", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content(ALL));
  }

  private ResultActions statusOf(String token, String jobId) throws Exception {
    return mockMvc.perform(get("/api/tasks/queue/{id}", jobId).header("Authorization", token));
  }

  private ResultActions file(String token, String jobId) throws Exception {
    return mockMvc.perform(get("/api/tasks/queue/{id}/file", jobId).header("Authorization", token));
  }

  private String awaitFinished(String token, String jobId) throws Exception {
    long deadline = System.nanoTime() + Duration.ofSeconds(10).toNanos();
    String body;

    do {
      body = statusOf(token, jobId).andReturn().getResponse().getContentAsString();

      if (!body.contains("\"in_progress\"")) {
        return body;
      }

      Thread.sleep(20);
    } while (System.nanoTime() < deadline);

    throw new AssertionError("Job did not finish: " + body);
  }

  private void awaitOutput(CapturedOutput output, String expected) throws InterruptedException {
    long deadline = System.nanoTime() + Duration.ofSeconds(10).toNanos();

    while (!output.getAll().contains(expected) && System.nanoTime() < deadline) {
      Thread.sleep(20);
    }

    assertThat(output.getAll()).contains(expected);
  }

  private String accountToken() throws Exception {
    return "Bearer "
        + JwtTestKeys.signJwt(
            JwtTestContextInitializer.getTestKeyPair(), "1", "1", "OWNER", "ACCOUNT", 900);
  }
}
