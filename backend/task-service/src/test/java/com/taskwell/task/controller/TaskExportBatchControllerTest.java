package com.taskwell.task.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockingDetails;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.kafka.TaskEventProducer;
import com.taskwell.task.repository.ChecklistItemRepository;
import com.taskwell.task.security.JwtTestContextInitializer;
import com.taskwell.task.security.JwtTestKeys;
import com.taskwell.task.test.MigrationUtil;
import jakarta.persistence.EntityManager;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.IntStream;
import org.hibernate.Session;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.invocation.InvocationOnMock;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    classes = TaskServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK,
    properties = "spring.jpa.show-sql=false")
@AutoConfigureMockMvc
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class TaskExportBatchControllerTest {

  private static final String ALL = "{\"mode\":\"ALL\"}";
  private static final LocalDateTime NEWEST = LocalDateTime.parse("2026-01-01T12:00:00");
  private static final int TASKS_SHARING_A_TIMESTAMP = 7;
  private static final long MICROS_BETWEEN_TIMESTAMPS = 333_333;

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private EntityManager entityManager;

  @MockitoSpyBean private ChecklistItemRepository checklistItemRepository;
  @MockitoBean private StringRedisTemplate redisTemplate;
  @MockitoBean private TaskEventProducer taskEventProducer;

  private final Map<String, String> redis = new ConcurrentHashMap<>();

  private record Row(long id, long assigneeId, String status, LocalDateTime updatedOn) {}

  @BeforeEach
  void setUp() throws Exception {
    redis.clear();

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
    MigrationUtil.apply(jdbcTemplate, "V5__add_export_order_index_to_tasks_table.sql");
    jdbcTemplate.update("INSERT INTO users (id) VALUES (1), (10)");
  }

  @ParameterizedTest
  @ValueSource(ints = {999, 1000, 1001, 2000, 2500})
  void exportsEveryTaskOnceInOrderAcrossBatches(int count) throws Exception {
    List<Row> rows = createTasks(count);

    assertThat(exportedIds(export(ALL, "OWNER"))).containsExactlyElementsOf(inExportOrder(rows));
  }

  @Test
  void continuesWithinTasksSharingAnUpdatedOnOnBothSidesOfABatchBoundary() throws Exception {
    List<Row> rows = createTasks(2500);
    List<Row> ordered = rows.stream().sorted(exportOrder()).toList();

    assertThat(ordered.get(999).updatedOn()).isEqualTo(ordered.get(1000).updatedOn());
    assertThat(ordered.get(1999).updatedOn()).isEqualTo(ordered.get(2000).updatedOn());
    assertThat(exportedIds(export(ALL, "OWNER"))).containsExactlyElementsOf(inExportOrder(rows));
  }

  @Test
  void loadsChecklistItemsForOneThousandTasksAtATime() throws Exception {
    List<Integer> batchSizes = new CopyOnWriteArrayList<>();

    createTasks(2500);
    doAnswer(
            invocation -> {
              batchSizes.add(invocation.<Collection<Long>>getArgument(0).size());

              return callRealRepository(invocation);
            })
        .when(checklistItemRepository)
        .findTitlesByTaskIds(any());

    export(ALL, "OWNER");

    assertThat(batchSizes).containsExactly(1000, 1000, 500);
  }

  @Test
  void releasesFinishedBatchesFromMemory() throws Exception {
    List<Integer> entitiesInMemory = new CopyOnWriteArrayList<>();

    createTasks(2500);
    doAnswer(
            invocation -> {
              entitiesInMemory.add(
                  entityManager.unwrap(Session.class).getStatistics().getEntityCount());

              return callRealRepository(invocation);
            })
        .when(checklistItemRepository)
        .findTitlesByTaskIds(any());

    export(ALL, "OWNER");

    assertThat(entitiesInMemory)
        .hasSize(3)
        .allSatisfy(count -> assertThat(count).isLessThanOrEqualTo(1000));
  }

  @Test
  void keepsScopeAndFilterOnEveryBatch() throws Exception {
    List<Row> expected =
        createTasks(5000).stream()
            .filter(row -> row.assigneeId() == 10 && row.status().equals("DONE"))
            .toList();
    String csv = export("{\"mode\":\"FILTERED\",\"status\":\"DONE\"}", "USER");

    assertThat(expected).hasSizeGreaterThan(1000);
    assertThat(exportedIds(csv)).containsExactlyElementsOf(inExportOrder(expected));
  }

  @Test
  void writesEachTasksChecklistItemsInEveryBatch() throws Exception {
    List<Row> ordered = createTasks(2500).stream().sorted(exportOrder()).toList();
    List<Row> sampled =
        List.of(ordered.get(0), ordered.get(999), ordered.get(1000), ordered.get(2499));

    sampled.forEach(row -> {
      createItem(row.id(), "first-" + row.id());
      createItem(row.id(), "second-" + row.id());
    });

    String csv = export(ALL, "OWNER");

    assertThat(csv.lines().filter(line -> line.contains("first-"))).hasSize(sampled.size());
    sampled.forEach(row ->
        assertThat(csv)
            .contains(
                "\r\n%d,%s,Task,,first-%d; second-%d,"
                    .formatted(row.id(), row.status(), row.id(), row.id())));
  }

  @Test
  void writesTheDataAsItWasWhenTheJobStartedDespiteConcurrentEdits() throws Exception {
    List<Row> rows = createTasks(2500);
    List<Row> ordered = rows.stream().sorted(exportOrder()).toList();
    Row exportedEarly = ordered.get(0);
    Row pendingToTop = ordered.get(2400);
    Row pendingToDelete = ordered.get(2401);
    Row pendingToRename = ordered.get(2402);
    AtomicBoolean edited = new AtomicBoolean();

    createItem(pendingToRename.id(), "original item");
    doAnswer(
            invocation -> {
              if (edited.compareAndSet(false, true)) {
                CompletableFuture.runAsync(
                        () -> {
                          moveTo(exportedEarly.id(), NEWEST.minusYears(1));
                          moveTo(pendingToTop.id(), NEWEST.plusYears(1));
                          jdbcTemplate.update(
                              "UPDATE tasks SET is_deleted = TRUE WHERE id = ?",
                              pendingToDelete.id());
                          jdbcTemplate.update(
                              "UPDATE tasks SET name = 'Renamed' WHERE id = ?",
                              pendingToRename.id());
                          jdbcTemplate.update("UPDATE checklist_items SET title = 'changed item'");
                          createTask(9999, 10, "TODO", NEWEST.minusYears(2));
                        })
                    .join();
              }

              return callRealRepository(invocation);
            })
        .when(checklistItemRepository)
        .findTitlesByTaskIds(any());

    String csv = export(ALL, "OWNER");

    assertThat(edited).isTrue();
    assertThat(exportedIds(csv)).containsExactlyElementsOf(inExportOrder(rows));
    assertThat(csv).contains("original item").doesNotContain("Renamed", "changed item");
  }

  private Object callRealRepository(InvocationOnMock invocation) throws Throwable {
    return mockingDetails(checklistItemRepository)
        .getMockCreationSettings()
        .getDefaultAnswer()
        .answer(invocation);
  }

  private List<Row> createTasks(int count) {
    List<Row> rows =
        IntStream.rangeClosed(1, count)
            .mapToObj(id ->
                new Row(
                    id,
                    id % 2 == 0 ? 10 : 1,
                    id % 3 == 0 ? "TODO" : "DONE",
                    updatedOnOfGroup((id * 37L % count) / TASKS_SHARING_A_TIMESTAMP)))
            .toList();
    List<Object[]> parameters = new ArrayList<>();

    rows.forEach(row ->
        parameters.add(
            new Object[] {
              row.id(), row.status(), row.assigneeId(), Timestamp.valueOf(row.updatedOn())
            }));
    jdbcTemplate.batchUpdate(
        "INSERT INTO tasks (id, name, status, account_id, assignee_id, inserted_on, updated_on)"
            + " VALUES (?, 'Task', ?, 1, ?, TIMESTAMP '2025-12-31 08:00:00', ?)",
        parameters);

    return rows;
  }

  private LocalDateTime updatedOnOfGroup(long group) {
    return NEWEST.minus(group * MICROS_BETWEEN_TIMESTAMPS, ChronoUnit.MICROS);
  }

  private void createTask(long id, long assigneeId, String status, LocalDateTime updatedOn) {
    jdbcTemplate.update(
        "INSERT INTO tasks (id, name, status, account_id, assignee_id, inserted_on, updated_on)"
            + " VALUES (?, 'Task', ?, 1, ?, ?, ?)",
        id,
        status,
        assigneeId,
        Timestamp.valueOf(updatedOn),
        Timestamp.valueOf(updatedOn));
  }

  private void createItem(long taskId, String title) {
    jdbcTemplate.update(
        "INSERT INTO checklist_items (task_id, title, is_completed, inserted_on, updated_on)"
            + " VALUES (?, ?, FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
        taskId,
        title);
  }

  private void moveTo(long taskId, LocalDateTime updatedOn) {
    jdbcTemplate.update(
        "UPDATE tasks SET updated_on = ? WHERE id = ?", Timestamp.valueOf(updatedOn), taskId);
  }

  private Comparator<Row> exportOrder() {
    return Comparator.comparing(Row::updatedOn).reversed().thenComparingLong(Row::id);
  }

  private List<Long> inExportOrder(List<Row> rows) {
    return rows.stream().sorted(exportOrder()).map(Row::id).toList();
  }

  private List<Long> exportedIds(String csv) {
    return csv.lines().skip(1).map(line -> Long.valueOf(line.split(",", 2)[0])).toList();
  }

  private String export(String request, String role) throws Exception {
    String token =
        "Bearer "
            + JwtTestKeys.signJwt(
                JwtTestContextInitializer.getTestKeyPair(),
                "OWNER".equals(role) ? "1" : "10",
                "1",
                role,
                "OWNER".equals(role) ? "ACCOUNT" : "USER",
                900);
    String started =
        mockMvc
            .perform(
                post("/api/tasks/queue/export")
                    .header("Authorization", token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(request))
            .andExpect(status().isAccepted())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String jobId = JsonPath.read(started, "$.jobId");

    awaitDone(token, jobId);

    return mockMvc
        .perform(get("/api/tasks/queue/{id}/file", jobId).header("Authorization", token))
        .andExpect(status().isOk())
        .andReturn()
        .getResponse()
        .getContentAsString(StandardCharsets.UTF_8);
  }

  private void awaitDone(String token, String jobId) throws Exception {
    long deadline = System.nanoTime() + Duration.ofSeconds(30).toNanos();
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

      Thread.sleep(50);
    } while (System.nanoTime() < deadline);

    throw new AssertionError("Job did not finish: " + body);
  }
}
