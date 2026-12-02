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
import com.taskwell.task.test.MigrationUtil;
import com.taskwell.taskservice.audit.AuditLog;
import com.taskwell.taskservice.audit.AuditLogRepository;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(
        classes = TaskServiceApplication.class,
        webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@Import(TaskControllerTest.TestConfig.class)
@Transactional
class TaskControllerTest {

    @Autowired private MockMvc mockMvc;

    @Autowired private JdbcTemplate jdbcTemplate;

    @Autowired private TaskRepository taskRepository;

    @Autowired private ChecklistItemRepository checklistItemRepository;

    @Autowired private AuditLogRepository auditLogRepository;

    @PersistenceContext private EntityManager entityManager;

    /**
     * Reloads the task through Hibernate so its checklist collection is a
     * managed PersistentList. Tasks mutated directly in tests (plain
     * ArrayList) aren't tracked by Hibernate's collection dirty checking,
     * so a reload is required for add/remove assertions to hit the database.
     */
    private Task reloadThroughHibernate(Task task) {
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

        auditLogRepository.deleteAll();

        Task task = new Task();
        task.setName("Existing task");
        task.setDescription("existing description");
        task.setStatus("TODO");
        taskRepository.save(task);
    }

    @Test
    void shouldReturnPaginatedTaskList() throws Exception {
        mockMvc.perform(get("/api/tasks?page=0&size=10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content[0].name").value("Existing task"));

        List<AuditLog> getLogs =
                auditLogRepository.findByRequestUrl("/api/tasks").stream()
                        .filter(log -> "GET".equals(log.getMethod()))
                        .toList();
        assertThat(getLogs).isNotEmpty();
        assertThat(getLogs.get(0).getStatus()).isEqualTo(200);
        assertThat(getLogs.get(0).getInsertedOn()).isNotNull();
    }

    @Test
    void shouldSortAndFilterTasks() throws Exception {
        Task another = new Task();
        another.setName("Other task");
        another.setDescription("d");
        another.setStatus("DONE");
        taskRepository.save(another);

        mockMvc.perform(get("/api/tasks?status=TODO&sort=name,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Existing task"));

        mockMvc.perform(get("/api/tasks?name=other"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Other task"));

        mockMvc.perform(get("/api/tasks?createdOn=" + LocalDate.now()))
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

        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(body))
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
                tasks.stream()
                        .filter(t -> t.getName().equals("New task"))
                        .findFirst()
                        .orElseThrow();
        assertThat(created.getChecklistItems()).hasSize(2);
        assertThat(created.getChecklistItems().get(0).isCompleted()).isFalse();

        List<AuditLog> postLogs =
                auditLogRepository.findByRequestUrl("/api/tasks").stream()
                        .filter(log -> "POST".equals(log.getMethod()))
                        .toList();
        assertThat(postLogs).hasSize(1);
        assertThat(postLogs.get(0).getStatus()).isEqualTo(200);
        assertThat(postLogs.get(0).getRequestPayload()).contains("New task");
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

        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(body))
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

        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldReturnSingleTask() throws Exception {
        Task saved = taskRepository.findAll().get(0);

        mockMvc.perform(get("/api/tasks/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(saved.getId()))
                .andExpect(jsonPath("$.name").value("Existing task"));

        mockMvc.perform(get("/api/tasks/{id}", 999L)).andExpect(status().isNotFound());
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

        mockMvc.perform(
                        put("/api/tasks/{id}", saved.getId())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Updated name"))
                .andExpect(jsonPath("$.status").value("DONE"));

        mockMvc.perform(
                        put("/api/tasks/{id}", 999L)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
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

        mockMvc.perform(
                        put("/api/tasks/{id}", saved.getId())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Updated name"))
                .andExpect(jsonPath("$.checklistItems").isArray())
                .andExpect(jsonPath("$.checklistItems.length()").value(2))
                .andExpect(jsonPath("$.checklistItems[0].title").value("first item"))
                .andExpect(jsonPath("$.checklistItems[0].completed").value(false))
                .andExpect(jsonPath("$.checklistItems[1].title").value("second item"));

        taskRepository.flush();
        Task updated = reloadThroughHibernate(saved);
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

        saved = reloadThroughHibernate(saved);

        String body =
                """
                {
                    "name": "Updated name",
                    "status": "DONE",
                    "checklistItems": []
                }
                """;

        mockMvc.perform(
                        put("/api/tasks/{id}", saved.getId())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checklistItems").isArray())
                .andExpect(jsonPath("$.checklistItems.length()").value(0));

        taskRepository.flush();
        saved = reloadThroughHibernate(saved);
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

        saved = reloadThroughHibernate(saved);

        String body =
                """
                {
                    "name": "Updated name",
                    "status": "DONE"
                }
                """;

        mockMvc.perform(
                        put("/api/tasks/{id}", saved.getId())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checklistItems.length()").value(1))
                .andExpect(jsonPath("$.checklistItems[0].title").value("existing item"));

        taskRepository.flush();
        saved = reloadThroughHibernate(saved);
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

        mockMvc.perform(
                        put("/api/tasks/{id}", saved.getId())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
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

        mockMvc.perform(delete("/api/tasks/{id}", taskId)).andExpect(status().isNoContent());

        assertThat(taskRepository.findById(taskId)).isEmpty();
        assertThat(checklistItemRepository.findByTaskId(taskId)).isEmpty();

        mockMvc.perform(delete("/api/tasks/{id}", taskId)).andExpect(status().isNotFound());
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
