package com.taskwell.task.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.entity.Task;
import com.taskwell.task.kafka.TaskEventProducer;
import com.taskwell.task.repository.TaskRepository;
import com.taskwell.task.security.JwtTestContextInitializer;
import com.taskwell.task.security.JwtTestKeys;
import com.taskwell.task.test.MigrationUtil;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(
    classes = TaskServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class TaskExportScopeControllerTest {

  private static final long ACCOUNT = 1L;
  private static final long ADMIN = 10L;
  private static final long USER = 11L;
  private static final long OTHER_ACCOUNT = 2L;

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private TaskRepository taskRepository;

  @MockitoBean private StringRedisTemplate redisTemplate;
  @MockitoBean private TaskEventProducer taskEventProducer;

  private final Map<String, String> redis = new ConcurrentHashMap<>();
  private final Map<String, Long> ids = new LinkedHashMap<>();

  @BeforeEach
  void setUp() throws Exception {
    redis.clear();
    ids.clear();

    ValueOperations<String, String> valueOperations = mock();

    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    when(valueOperations.get(anyString()))
        .thenAnswer(invocation -> redis.get(invocation.<String>getArgument(0)));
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
    jdbcTemplate.update("INSERT INTO users (id) VALUES (1), (2), (10), (11)");

    createTask("report", ACCOUNT, USER, "Weekly Report", "TODO", "2026-03-01T00:00:00");
    createTask("review", ACCOUNT, ADMIN, "Review report", "DONE", "2026-03-01T23:59:59");
    createTask("milk", ACCOUNT, USER, "Buy milk", "IN_PROGRESS", "2026-03-03T12:00:00");
    createTask("plan", ACCOUNT, ACCOUNT, "Plan sprint", "TODO", "2026-02-28T23:59:59");
    createTask(
        "foreignForUser", OTHER_ACCOUNT, USER, "Foreign report", "TODO", "2026-03-01T10:00:00");
    createTask("deleted", ACCOUNT, USER, "Deleted report", "TODO", "2026-03-01T10:00:00");
    createTask("foreign", OTHER_ACCOUNT, OTHER_ACCOUNT, "Report", "TODO", "2026-03-01T10:00:00");

    jdbcTemplate.update("UPDATE tasks SET is_deleted = TRUE WHERE id = ?", ids.get("deleted"));
  }

  @ParameterizedTest
  @ValueSource(strings = {"OWNER", "ADMIN"})
  void exportsEveryTaskOfTheAccountForOwnersAndAdmins(String role) throws Exception {
    long subject = "OWNER".equals(role) ? ACCOUNT : ADMIN;

    assertThat(exportedIds(token(subject, ACCOUNT, role), "{\"mode\":\"ALL\"}"))
        .containsExactlyInAnyOrderElementsOf(idsOf("report", "review", "milk", "plan"));
  }

  @ParameterizedTest
  @NullSource
  @ValueSource(strings = {"USER", "GUEST"})
  void exportsOnlyTheAssignedTasksForAnyOtherOrMissingRole(String role) throws Exception {
    assertThat(exportedIds(token(USER, ACCOUNT, role), "{\"mode\":\"ALL\"}"))
        .containsExactlyInAnyOrderElementsOf(idsOf("report", "milk"));
  }

  @Test
  void keepsAccountsIsolatedInBothModes() throws Exception {
    String otherOwner = token(OTHER_ACCOUNT, OTHER_ACCOUNT, "OWNER");

    assertThat(exportedIds(otherOwner, "{\"mode\":\"ALL\"}"))
        .containsExactlyInAnyOrderElementsOf(idsOf("foreign", "foreignForUser"));
    assertThat(exportedIds(otherOwner, "{\"mode\":\"FILTERED\",\"name\":\"report\"}"))
        .containsExactlyInAnyOrderElementsOf(idsOf("foreign", "foreignForUser"));
  }

  @Test
  void ignoresFilterValuesWhenExportingAllData() throws Exception {
    String body =
        "{\"mode\":\"ALL\",\"name\":\"milk\",\"status\":\"DONE\",\"insertedOn\":\"2026-03-01\"}";

    assertThat(exportedIds(token(ACCOUNT, ACCOUNT, "OWNER"), body))
        .containsExactlyInAnyOrderElementsOf(idsOf("report", "review", "milk", "plan"));
  }

  static Stream<Arguments> filters() {
    return Stream.of(
        Arguments.of(Map.of(), List.of("report", "review", "milk", "plan")),
        Arguments.of(
            Map.of("name", "", "status", "", "insertedOn", ""),
            List.of("report", "review", "milk", "plan")),
        Arguments.of(Map.of("name", "  "), List.of("report", "review", "milk", "plan")),
        Arguments.of(Map.of("name", "rePORT"), List.of("report", "review")),
        Arguments.of(Map.of("status", "TODO"), List.of("report", "plan")),
        Arguments.of(Map.of("status", "IN_PROGRESS"), List.of("milk")),
        Arguments.of(Map.of("insertedOn", "2026-03-01"), List.of("report", "review")),
        Arguments.of(
            Map.of("name", "report", "status", "DONE", "insertedOn", "2026-03-01"),
            List.of("review")),
        Arguments.of(Map.of("name", "nothing"), List.of()));
  }

  @ParameterizedTest
  @MethodSource("filters")
  void listsTheAccountTasksMatchingTheFilter(Map<String, String> filter, List<String> expected)
      throws Exception {
    assertThat(listedIds(token(ACCOUNT, ACCOUNT, "OWNER"), filter))
        .containsExactlyInAnyOrderElementsOf(idsOf(expected.toArray(String[]::new)));
  }

  @ParameterizedTest
  @MethodSource("filters")
  void exportsTheSameTasksAsTheListForTheFilter(Map<String, String> filter, List<String> expected)
      throws Exception {
    Map<String, String> body = new LinkedHashMap<>(filter);

    body.put("mode", "FILTERED");

    assertThat(exportedIds(token(ACCOUNT, ACCOUNT, "OWNER"), toJson(body)))
        .containsExactlyInAnyOrderElementsOf(idsOf(expected.toArray(String[]::new)));
  }

  @Test
  void appliesTheFilterWithinTheAssignedTasksOfAUser() throws Exception {
    assertThat(
            exportedIds(
                token(USER, ACCOUNT, "USER"), "{\"mode\":\"FILTERED\",\"name\":\"report\"}"))
        .containsExactlyElementsOf(idsOf("report"));
  }

  @Test
  void stillListsTheWholeAccountForAUser() throws Exception {
    assertThat(listedIds(token(USER, ACCOUNT, "USER"), Map.of()))
        .containsExactlyInAnyOrderElementsOf(idsOf("report", "review", "milk", "plan"));
  }

  @ParameterizedTest
  @ValueSource(strings = {"\"yesterday\"", "\"2026-13-01\""})
  void rejectsAMalformedCreatedOnDate(String insertedOn) throws Exception {
    mockMvc
        .perform(
            exportRequest(
                token(ACCOUNT, ACCOUNT, "OWNER"),
                "{\"mode\":\"FILTERED\",\"insertedOn\":" + insertedOn + "}"))
        .andExpect(status().isBadRequest());

    assertThat(redis).isEmpty();
  }

  private void createTask(
      String key,
      long accountId,
      long assigneeId,
      String name,
      String taskStatus,
      String insertedOn) {
    Task task = new Task();

    task.setName(name);
    task.setStatus(taskStatus);
    task.setAccountId(accountId);
    task.setAssigneeId(assigneeId);

    long id = taskRepository.save(task).getId();

    jdbcTemplate.update(
        "UPDATE tasks SET inserted_on = CAST(? AS TIMESTAMP) WHERE id = ?",
        insertedOn.replace('T', ' '),
        id);
    ids.put(key, id);
  }

  private List<Long> idsOf(String... keys) {
    return Stream.of(keys).map(ids::get).toList();
  }

  private List<Long> listedIds(String token, Map<String, String> filter) throws Exception {
    MockHttpServletRequestBuilder request = get("/api/tasks").header("Authorization", token);

    filter.forEach(request::param);

    String body =
        mockMvc
            .perform(request)
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    List<Number> listed = JsonPath.read(body, "$.content[*].id");

    return listed.stream().map(Number::longValue).toList();
  }

  private List<Long> exportedIds(String token, String body) throws Exception {
    String started =
        mockMvc
            .perform(exportRequest(token, body))
            .andExpect(status().isAccepted())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String jobId = JsonPath.read(started, "$.jobId");

    awaitDone(token, jobId);

    String csv =
        mockMvc
            .perform(get("/api/tasks/queue/{id}/file", jobId).header("Authorization", token))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString(StandardCharsets.UTF_8);

    return csv.lines().skip(1).map(row -> Long.valueOf(row.split(",")[0])).toList();
  }

  private MockHttpServletRequestBuilder exportRequest(String token, String body) {
    return post("/api/tasks/queue/export")
        .header("Authorization", token)
        .contentType(MediaType.APPLICATION_JSON)
        .content(body);
  }

  private void awaitDone(String token, String jobId) throws Exception {
    long deadline = System.nanoTime() + Duration.ofSeconds(10).toNanos();
    String body;

    do {
      body =
          mockMvc
              .perform(get("/api/tasks/queue/{id}", jobId).header("Authorization", token))
              .andReturn()
              .getResponse()
              .getContentAsString();

      if (body.contains("\"done\"")) {
        return;
      }

      Thread.sleep(20);
    } while (System.nanoTime() < deadline);

    throw new AssertionError("Job did not finish: " + body);
  }

  private String toJson(Map<String, String> body) {
    return body.entrySet().stream()
        .map(entry -> "\"%s\":\"%s\"".formatted(entry.getKey(), entry.getValue()))
        .collect(Collectors.joining(",", "{", "}"));
  }

  private String token(long subject, long accountId, String role) throws Exception {
    return "Bearer "
        + JwtTestKeys.signJwt(
            JwtTestContextInitializer.getTestKeyPair(),
            String.valueOf(subject),
            String.valueOf(accountId),
            role,
            "OWNER".equals(role) ? "ACCOUNT" : "USER",
            900);
  }
}
