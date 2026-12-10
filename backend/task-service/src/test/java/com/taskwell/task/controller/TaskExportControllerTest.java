package com.taskwell.task.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.kafka.TaskEventProducer;
import com.taskwell.task.repository.TaskRepository;
import com.taskwell.task.security.JwtTestContextInitializer;
import com.taskwell.task.security.JwtTestKeys;
import com.taskwell.task.test.MigrationUtil;
import com.taskwell.taskservice.audit.AuditLog;
import com.taskwell.taskservice.audit.AuditLogRepository;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentMatchers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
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
class TaskExportControllerTest {

  private static final String HEADER =
      "id,status,name,description,checklistItems,account_id,assignee_id,inserted_on,updated_on\r\n";
  private static final String ALL = "{\"mode\":\"ALL\"}";

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private AuditLogRepository auditLogRepository;

  @MockitoSpyBean private TaskRepository taskRepository;
  @MockitoBean private StringRedisTemplate redisTemplate;
  @MockitoBean private TaskEventProducer taskEventProducer;

  private final Map<String, String> redis = new ConcurrentHashMap<>();
  private final Map<String, Duration> timesToLive = new ConcurrentHashMap<>();

  @BeforeEach
  void setUp() throws Exception {
    redis.clear();
    timesToLive.clear();

    ValueOperations<String, String> valueOperations = mock();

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

    jdbcTemplate.execute("DROP TABLE IF EXISTS checklist_items");
    jdbcTemplate.execute("DROP TABLE IF EXISTS tasks");
    jdbcTemplate.execute("DROP TABLE IF EXISTS audit_log");
    jdbcTemplate.execute("DROP TABLE IF EXISTS users");
    jdbcTemplate.execute("CREATE TABLE users (id BIGINT PRIMARY KEY)");
    MigrationUtil.apply(jdbcTemplate, "V1__create_tasks_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_checklist_items_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V3__create_audit_log_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V4__add_is_deleted_to_tasks_table.sql");
    jdbcTemplate.update("INSERT INTO users (id) VALUES (1), (2), (10), (11), (20)");
  }

  @ParameterizedTest
  @ValueSource(strings = {"OWNER", "ADMIN"})
  void exportsEveryTaskOfTheAccountOnly(String role) throws Exception {
    long own = createTask(1L, 1L, "Own", "2026-01-03T10:00:00");
    long assigned = createTask(1L, 10L, "Assigned", "2026-01-02T10:00:00");
    long deleted = createTask(1L, 10L, "Deleted", "2026-01-05T10:00:00");

    createTask(2L, 20L, "Other account", "2026-01-04T10:00:00");
    jdbcTemplate.update("UPDATE tasks SET is_deleted = TRUE WHERE id = ?", deleted);

    String token = bearerToken("1", 1L, role);
    String csv = export(token);

    assertThat(csv.split("\r\n"))
        .hasSize(3)
        .satisfies(rows -> {
          assertThat(rows[1]).startsWith(own + ",TODO,Own,");
          assertThat(rows[2]).startsWith(assigned + ",TODO,Assigned,");
        });
  }

  @Test
  void eachRequesterGetsTheTasksOfTheirOwnAccount() throws Exception {
    createTask(1L, 1L, "First account", "2026-01-01T10:00:00");
    createTask(2L, 2L, "Second account", "2026-01-01T10:00:00");

    assertThat(export(bearerToken("2", 2L, "OWNER")))
        .contains("Second account")
        .doesNotContain("First account");
  }

  @Test
  void writesColumnsInOrderWithRowsNewestUpdateFirst() throws Exception {
    long older = createTask(1L, 10L, "Older", "2026-01-01T09:00:00");
    long newer = createTask(1L, 11L, "Newer", "2026-02-01T09:30:15", "first", "second");

    jdbcTemplate.update("UPDATE tasks SET description = 'About' WHERE id = ?", newer);

    String csv = export(accountToken());

    assertThat(csv)
        .isEqualTo(
            HEADER
                + newer
                + ",TODO,Newer,About,first; second,1,11,2025-12-31T08:00:00,2026-02-01T09:30:15\r\n"
                + older
                + ",TODO,Older,,,1,10,2025-12-31T08:00:00,2026-01-01T09:00:00\r\n");
  }

  @Test
  void quotesCommasQuotesAndLineBreaksAndKeepsNonLatinText() throws Exception {
    long id = createTask(1L, 10L, "Milk, eggs", "2026-01-01T09:00:00", "Привет 日本");

    jdbcTemplate.update(
        "UPDATE tasks SET description = ? WHERE id = ?", "say \"hi\"\nthen\rleave", id);

    String csv = export(accountToken());

    assertThat(csv)
        .contains(id + ",TODO,\"Milk, eggs\",\"say \"\"hi\"\"\nthen\rleave\",Привет 日本,1,10,");
  }

  @ParameterizedTest
  @ValueSource(strings = {"=", "+", "-", "@"})
  void prefixesCellsThatASpreadsheetCouldRunAsFormulas(String prefix) throws Exception {
    long id = createTask(1L, 10L, prefix + "name", "2026-01-01T09:00:00", prefix + "item");

    jdbcTemplate.update(
        "UPDATE tasks SET description = ?, status = ? WHERE id = ?",
        prefix + "1,2",
        prefix + "S",
        id);

    String csv = export(accountToken());

    assertThat(csv)
        .contains(
            id
                + ",'"
                + prefix
                + "S,'"
                + prefix
                + "name,\"'"
                + prefix
                + "1,2\",'"
                + prefix
                + "item,1,10,");
  }

  @Test
  void writesOnlyTheHeaderWhenThereAreNoTasks() throws Exception {
    assertThat(export(accountToken())).isEqualTo(HEADER);
  }

  @Test
  void reportsStatusAndServesTheNamedUtf8Attachment() throws Exception {
    String token = accountToken();
    String jobId = start(token);
    String body = awaitDone(token, jobId);
    MockHttpServletResponse file =
        file(token, jobId).andExpect(status().isOk()).andReturn().getResponse();

    assertThat(UUID.fromString(jobId).toString()).isEqualTo(jobId);
    assertThat(body)
        .isEqualTo(
            "{\"jobId\":\"%s\",\"status\":\"done\",\"data\":{\"csvUrl\":\"/api/tasks/queue/%s/file\"},\"error\":null}"
                .formatted(jobId, jobId));
    assertThat(file.getContentType()).isEqualTo("text/csv;charset=UTF-8");
    assertThat(file.getHeader(HttpHeaders.CONTENT_DISPOSITION))
        .matches("attachment; filename=\"taskwell-tasks-\\d{8}-\\d{6}\\.csv\"");
  }

  @Test
  void reportsInProgressWithoutDataOrFileWhileTheJobRuns() throws Exception {
    CountDownLatch release = new CountDownLatch(1);

    doAnswer(
            invocation -> {
              release.await(10, TimeUnit.SECONDS);

              return List.of();
            })
        .when(taskRepository)
        .findAll(ArgumentMatchers.<Specification<Task>>any(), any(Sort.class));

    String token = accountToken();
    String jobId = start(token);

    try {
      assertThat(statusOf(token, jobId).andReturn().getResponse().getContentAsString())
          .isEqualTo(
              "{\"jobId\":\"%s\",\"status\":\"in_progress\",\"data\":null,\"error\":null}"
                  .formatted(jobId));
      file(token, jobId).andExpect(status().isNotFound());
    } finally {
      release.countDown();
    }

    awaitDone(token, jobId);
  }

  @Test
  void keepsJobStateAndFileForTenMinutesAfterTheJobFinishes() throws Exception {
    String token = accountToken();
    String jobId = start(token);

    awaitDone(token, jobId);

    assertThat(timesToLive.values()).isNotEmpty().containsOnly(Duration.ofMinutes(10));
  }

  @Test
  void reportsAServerErrorWhenTheStoredJobCannotBeRead() throws Exception {
    String token = accountToken();
    String jobId = start(token);

    awaitDone(token, jobId);
    redis.replaceAll((key, value) -> "{");

    statusOf(token, jobId).andExpect(status().isInternalServerError());
    file(token, jobId).andExpect(status().isInternalServerError());
  }

  @Test
  void returnsNotFoundOnceTheJobHasExpired() throws Exception {
    String token = accountToken();
    String jobId = start(token);

    awaitDone(token, jobId);
    redis.clear();

    statusOf(token, jobId).andExpect(status().isNotFound());
    file(token, jobId).andExpect(status().isNotFound());
  }

  @ParameterizedTest
  @ValueSource(strings = {"00000000-0000-0000-0000-000000000000", "not-a-job", "export"})
  void returnsNotFoundForAnUnknownJob(String jobId) throws Exception {
    statusOf(accountToken(), jobId).andExpect(status().isNotFound());
    file(accountToken(), jobId).andExpect(status().isNotFound());
  }

  @Test
  void hidesTheJobFromEveryoneButTheRequester() throws Exception {
    String owner = accountToken();
    String jobId = start(owner);

    awaitDone(owner, jobId);

    for (String other : List.of(bearerToken("11", 1L, "ADMIN"), bearerToken("2", 2L, "OWNER"))) {
      statusOf(other, jobId).andExpect(status().isNotFound());
      file(other, jobId).andExpect(status().isNotFound());
    }
  }

  @Test
  void requiresAValidAccessTokenOnAllThreeEndpoints() throws Exception {
    UUID jobId = UUID.randomUUID();
    String expired =
        "Bearer "
            + JwtTestKeys.signJwt(
                JwtTestContextInitializer.getTestKeyPair(), "1", "1", "OWNER", "ACCOUNT", -60);

    mockMvc
        .perform(
            post("/api/tasks/queue/export").contentType(MediaType.APPLICATION_JSON).content(ALL))
        .andExpect(status().isUnauthorized());
    mockMvc.perform(get("/api/tasks/queue/{id}", jobId)).andExpect(status().isUnauthorized());
    mockMvc.perform(get("/api/tasks/queue/{id}/file", jobId)).andExpect(status().isUnauthorized());
    startRequest(expired, ALL).andExpect(status().isUnauthorized());
    statusOf(expired, jobId.toString()).andExpect(status().isUnauthorized());
    file(expired, jobId.toString()).andExpect(status().isUnauthorized());
    assertThat(redis).isEmpty();
  }

  @ParameterizedTest
  @ValueSource(strings = {"{}", "{\"mode\":null}", "{\"mode\":\"SOME\"}", "null", "[]", "{"})
  void rejectsAnInvalidStartRequestWithoutCreatingAJob(String body) throws Exception {
    startRequest(accountToken(), body)
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Invalid job request"));

    assertThat(redis).isEmpty();
  }

  @Test
  void returnsNotFoundForAnUnknownJobType() throws Exception {
    mockMvc
        .perform(
            post("/api/tasks/queue/import")
                .header("Authorization", accountToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content(ALL))
        .andExpect(status().isNotFound());

    assertThat(redis).isEmpty();
  }

  @Test
  void writesAllThreeCallsToTheAuditLog() throws Exception {
    String token = accountToken();
    String jobId = start(token);

    awaitDone(token, jobId);
    auditLogRepository.deleteAll();

    String secondJobId = start(token);

    statusOf(token, secondJobId);
    file(token, jobId);

    List<AuditLog> logs = auditLogRepository.findAll();

    assertThat(logs)
        .extracting(AuditLog::getMethod, AuditLog::getRequestUrl)
        .containsExactly(
            tuple("POST", "/api/tasks/queue/export"),
            tuple("GET", "/api/tasks/queue/" + secondJobId),
            tuple("GET", "/api/tasks/queue/" + jobId + "/file"));
    assertThat(logs.get(0).getRequestPayload()).contains("ALL");

    awaitDone(token, secondJobId);
  }

  @Test
  void runsFourJobsAtOnceAndLetsOneHundredMoreWait() throws Exception {
    CountDownLatch release = new CountDownLatch(1);

    doAnswer(
            invocation -> {
              release.await(30, TimeUnit.SECONDS);

              return List.of();
            })
        .when(taskRepository)
        .findAll(ArgumentMatchers.<Specification<Task>>any(), any(Sort.class));

    String token = accountToken();
    List<String> jobIds = new ArrayList<>();

    try {
      for (int accepted = 0; accepted < 104; accepted++) {
        jobIds.add(start(token));
      }

      startRequest(token, ALL).andExpect(status().isServiceUnavailable());
      verify(taskRepository, after(500).times(4))
          .findAll(ArgumentMatchers.<Specification<Task>>any(), any(Sort.class));
    } finally {
      release.countDown();
    }

    for (String jobId : jobIds) {
      awaitDone(token, jobId);
    }
  }

  @Test
  void logsAndDoesNotRetryAJobThatThrows(CapturedOutput output) throws Exception {
    doThrow(new IllegalStateException("boom"))
        .when(taskRepository)
        .findAll(ArgumentMatchers.<Specification<Task>>any(), any(Sort.class));

    String jobId = start(accountToken());

    verify(taskRepository, after(500).times(1))
        .findAll(ArgumentMatchers.<Specification<Task>>any(), any(Sort.class));
    assertThat(output).contains("Job with id=" + jobId + " failed");
  }

  private long createTask(
      Long accountId, Long assigneeId, String name, String updatedOn, String... itemTitles) {
    Task task = new Task();

    task.setName(name);
    task.setStatus("TODO");
    task.setAccountId(accountId);
    task.setAssigneeId(assigneeId);

    List<ChecklistItem> items = new ArrayList<>();

    for (String title : itemTitles) {
      ChecklistItem item = new ChecklistItem();

      item.setTitle(title);
      item.setTask(task);
      items.add(item);
    }

    task.setChecklistItems(items);

    long id = taskRepository.save(task).getId();

    jdbcTemplate.update(
        "UPDATE tasks SET inserted_on = TIMESTAMP '2025-12-31 08:00:00',"
            + " updated_on = CAST(? AS TIMESTAMP) WHERE id = ?",
        updatedOn.replace('T', ' '),
        id);

    return id;
  }

  private String export(String token) throws Exception {
    String jobId = start(token);

    awaitDone(token, jobId);

    return file(token, jobId)
        .andExpect(status().isOk())
        .andReturn()
        .getResponse()
        .getContentAsString(StandardCharsets.UTF_8);
  }

  private String start(String token) throws Exception {
    String body =
        startRequest(token, ALL)
            .andExpect(status().isAccepted())
            .andReturn()
            .getResponse()
            .getContentAsString();

    return JsonPath.read(body, "$.jobId");
  }

  private ResultActions startRequest(String token, String body) throws Exception {
    return mockMvc.perform(
        post("/api/tasks/queue/export")
            .header("Authorization", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content(body));
  }

  private ResultActions statusOf(String token, String jobId) throws Exception {
    return mockMvc.perform(get("/api/tasks/queue/{id}", jobId).header("Authorization", token));
  }

  private ResultActions file(String token, String jobId) throws Exception {
    return mockMvc.perform(get("/api/tasks/queue/{id}/file", jobId).header("Authorization", token));
  }

  private String awaitDone(String token, String jobId) throws Exception {
    long deadline = System.nanoTime() + Duration.ofSeconds(10).toNanos();
    String body;

    do {
      body = statusOf(token, jobId).andReturn().getResponse().getContentAsString();

      if (body.contains("\"done\"")) {
        return body;
      }

      Thread.sleep(20);
    } while (System.nanoTime() < deadline);

    throw new AssertionError("Job did not finish: " + body);
  }

  private String accountToken() throws Exception {
    return bearerToken("1", 1L, "OWNER");
  }

  private String bearerToken(String subject, Long accountId, String role) throws Exception {
    return "Bearer "
        + JwtTestKeys.signJwt(
            JwtTestContextInitializer.getTestKeyPair(),
            subject,
            String.valueOf(accountId),
            role,
            "OWNER".equals(role) ? "ACCOUNT" : "USER",
            900);
  }
}
