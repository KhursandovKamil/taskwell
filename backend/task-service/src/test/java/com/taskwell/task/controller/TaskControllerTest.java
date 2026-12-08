package com.taskwell.task.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.kafka.TaskEventProducer;
import com.taskwell.task.repository.ChecklistItemRepository;
import com.taskwell.task.repository.TaskRepository;
import com.taskwell.task.security.JwtTestContextInitializer;
import com.taskwell.task.security.JwtTestKeys;
import com.taskwell.task.test.MigrationUtil;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(
    classes = TaskServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
@Import(TaskControllerTest.TestConfig.class)
@Transactional
class TaskControllerTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private TaskRepository taskRepository;
  @Autowired private ChecklistItemRepository checklistItemRepository;
  @PersistenceContext private EntityManager entityManager;

  private Task reloadTask(Task task) {
    entityManager.flush();
    entityManager.clear();
    return taskRepository.findById(task.getId()).orElseThrow();
  }

  @BeforeEach
  void setUp() throws Exception {
    // Bootstrap the schema directly from the Flyway migration files.
    jdbcTemplate.execute("DROP TABLE IF EXISTS checklist_items");
    jdbcTemplate.execute("DROP TABLE IF EXISTS tasks");
    jdbcTemplate.execute("DROP TABLE IF EXISTS audit_log");
    MigrationUtil.apply(jdbcTemplate, "V1__create_tasks_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_checklist_items_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V3__create_audit_log_table.sql");

    Task task = new Task();

    task.setName("Existing task");
    task.setDescription("existing description");
    task.setStatus("TODO");
    task.setAccountId(1L);
    taskRepository.save(task);
  }

  @Test
  void shouldSortAndFilterTasks() throws Exception {
    Task another = new Task();

    another.setName("Other task");
    another.setDescription("d");
    another.setStatus("DONE");
    another.setAccountId(1L);
    taskRepository.save(another);

    mockMvc
        .perform(get("/api/tasks?status=TODO&sort=name,asc").header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1))
        .andExpect(jsonPath("$.content[0].name").value("Existing task"));

    mockMvc
        .perform(get("/api/tasks?name=other").header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1))
        .andExpect(jsonPath("$.content[0].name").value("Other task"));

    mockMvc
        .perform(
            get("/api/tasks?insertedOn=" + LocalDate.now()).header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(2));
  }

  @Test
  void shouldCreateTaskWithChecklistItems() throws Exception {
    String body =
        """
        {
            "name": "New task",
            "description": "do something",
            "checklistItems": ["first item", "second item"]
        }
        """;

    mockMvc
        .perform(
            post("/api/tasks")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken()))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.name").value("New task"))
        .andExpect(jsonPath("$.status").value("TODO"))
        .andExpect(jsonPath("$.checklistItems").isArray())
        .andExpect(jsonPath("$.checklistItems.length()").value(2))
        .andExpect(jsonPath("$.checklistItems[0].title").value("first item"))
        .andExpect(jsonPath("$.checklistItems[0].completed").value(false));

    List<Task> tasks = taskRepository.findAll();
    assertThat(tasks).hasSize(2);
    Task created =
        tasks.stream().filter(t -> t.getName().equals("New task")).findFirst().orElseThrow();
    assertThat(created.getChecklistItems()).hasSize(2);
    assertThat(created.getChecklistItems().get(0).isCompleted()).isFalse();
  }

  @Test
  void shouldRejectCreateTaskWithBlankName() throws Exception {
    String body =
        """
        {
            "name": "   ",
            "description": "d"
        }
        """;

    mockMvc
        .perform(
            post("/api/tasks")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken()))
        .andExpect(status().isBadRequest());

    assertThat(taskRepository.findAll()).hasSize(1);
  }

  @Test
  void shouldRejectCreateTaskWithTooLongName() throws Exception {
    String body =
        """
        {
            "name": "%s",
            "description": "d"
        }
        """
            .formatted("a".repeat(101));

    mockMvc
        .perform(
            post("/api/tasks")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken()))
        .andExpect(status().isBadRequest());
  }

  @Test
  void shouldReturnSingleTask() throws Exception {
    Task saved = taskRepository.findAll().get(0);

    mockMvc
        .perform(get("/api/tasks/{id}", saved.getId()).header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(saved.getId()))
        .andExpect(jsonPath("$.name").value("Existing task"));

    mockMvc
        .perform(get("/api/tasks/{id}", 999L).header("Authorization", bearerToken()))
        .andExpect(status().isNotFound());
  }

  @Test
  void shouldUpdateTask() throws Exception {
    Task saved = taskRepository.findAll().get(0);
    String body =
        """
        {
            "name": "Updated name",
            "description": "updated description",
            "status": "DONE"
        }
        """;

    mockMvc
        .perform(
            put("/api/tasks/{id}", saved.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("Updated name"))
        .andExpect(jsonPath("$.status").value("DONE"));

    mockMvc
        .perform(
            put("/api/tasks/{id}", 999L)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken()))
        .andExpect(status().isNotFound());
  }

  @Test
  void shouldUpdateTaskChecklistItems() throws Exception {
    Task saved = taskRepository.findAll().get(0);
    String body =
        """
        {
            "name": "Updated name",
            "description": "updated description",
            "status": "DONE",
            "checklistItems": ["first item", "second item"]
        }
        """;

    mockMvc
        .perform(
            put("/api/tasks/{id}", saved.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("Updated name"))
        .andExpect(jsonPath("$.checklistItems").isArray())
        .andExpect(jsonPath("$.checklistItems.length()").value(2))
        .andExpect(jsonPath("$.checklistItems[0].title").value("first item"))
        .andExpect(jsonPath("$.checklistItems[0].completed").value(false))
        .andExpect(jsonPath("$.checklistItems[1].title").value("second item"));

    taskRepository.flush();
    Task updated = reloadTask(saved);
    assertThat(updated.getChecklistItems()).hasSize(2);
    assertThat(updated.getChecklistItems().get(0).getTitle()).isEqualTo("first item");
    assertThat(updated.getChecklistItems().get(0).isCompleted()).isFalse();
    assertThat(updated.getChecklistItems().get(1).getTitle()).isEqualTo("second item");
  }

  @Test
  void shouldClearChecklistItemsWhenEmptyListSent() throws Exception {
    Task saved = taskRepository.findAll().get(0);
    ChecklistItem item = new ChecklistItem();
    item.setTask(saved);
    item.setTitle("existing item");
    item.setCompleted(false);
    saved.getChecklistItems().add(item);
    taskRepository.save(saved);

    saved = reloadTask(saved);

    String body =
        """
        {
            "name": "Updated name",
            "status": "DONE",
            "checklistItems": []
        }
        """;

    mockMvc
        .perform(
            put("/api/tasks/{id}", saved.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.checklistItems").isArray())
        .andExpect(jsonPath("$.checklistItems.length()").value(0));

    taskRepository.flush();
    saved = reloadTask(saved);
    assertThat(saved.getChecklistItems()).isEmpty();
    assertThat(checklistItemRepository.findByTaskId(saved.getId())).isEmpty();
  }

  @Test
  void shouldLeaveChecklistItemsUntouchedWhenNotInPayload() throws Exception {
    Task saved = taskRepository.findAll().get(0);
    ChecklistItem item = new ChecklistItem();
    item.setTask(saved);
    item.setTitle("existing item");
    item.setCompleted(false);
    saved.getChecklistItems().add(item);
    taskRepository.save(saved);

    saved = reloadTask(saved);

    String body =
        """
        {
            "name": "Updated name",
            "status": "DONE"
        }
        """;

    mockMvc
        .perform(
            put("/api/tasks/{id}", saved.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.checklistItems.length()").value(1))
        .andExpect(jsonPath("$.checklistItems[0].title").value("existing item"));

    taskRepository.flush();
    saved = reloadTask(saved);
    assertThat(saved.getChecklistItems()).hasSize(1);
    assertThat(saved.getChecklistItems().get(0).getTitle()).isEqualTo("existing item");
  }

  @Test
  void shouldRejectUpdateWithBlankName() throws Exception {
    Task saved = taskRepository.findAll().get(0);
    String body =
        """
        {
            "name": "",
            "description": "d",
            "status": "TODO"
        }
        """;

    mockMvc
        .perform(
            put("/api/tasks/{id}", saved.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken()))
        .andExpect(status().isBadRequest());

    assertThat(taskRepository.findById(saved.getId()).orElseThrow().getName())
        .isEqualTo("Existing task");
  }

  @Test
  void shouldDeleteTaskAndCascadeChecklistItems() throws Exception {
    Task saved = taskRepository.findAll().get(0);
    ChecklistItem item = new ChecklistItem();
    item.setTask(saved);
    item.setTitle("item");
    item.setCompleted(false);
    saved.getChecklistItems().add(item);
    taskRepository.save(saved);

    Long taskId = saved.getId();

    mockMvc
        .perform(delete("/api/tasks/{id}", taskId).header("Authorization", bearerToken()))
        .andExpect(status().isNoContent());

    assertThat(taskRepository.findById(taskId)).isEmpty();
    assertThat(checklistItemRepository.findByTaskId(taskId)).isEmpty();

    mockMvc
        .perform(delete("/api/tasks/{id}", taskId).header("Authorization", bearerToken()))
        .andExpect(status().isNotFound());
  }

  private String bearerToken() throws Exception {
    return "Bearer "
        + JwtTestKeys.signJwt(
            JwtTestContextInitializer.getTestKeyPair(), "subject-1", "1", "OWNER", "USER", 900);
  }

  @TestConfiguration
  static class TestConfig {
    @Bean
    @Primary
    public TaskEventProducer taskEventProducer() {
      return Mockito.mock(TaskEventProducer.class);
    }
  }
}
