package com.taskwell.task.kafka;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.common.dto.NotificationCreateDTO;
import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.repository.TaskRepository;
import com.taskwell.task.test.MigrationUtil;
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

@SpringBootTest(
        classes = TaskServiceApplication.class,
        webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@Import(TaskEventAspectTest.TestConfig.class)
class TaskEventAspectTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private TaskRepository taskRepository;
    @Autowired private TaskEventProducer taskEventProducer;

    @BeforeEach
    void setUp() throws Exception {
        jdbcTemplate.execute("DROP TABLE IF EXISTS checklist_items");
        jdbcTemplate.execute("DROP TABLE IF EXISTS tasks");
        jdbcTemplate.execute("DROP TABLE IF EXISTS audit_log");
        MigrationUtil.apply(jdbcTemplate, "V1__create_tasks_table.sql");
        MigrationUtil.apply(jdbcTemplate, "V2__create_checklist_items_table.sql");
        MigrationUtil.apply(jdbcTemplate, "V3__create_audit_log_table.sql");
        taskRepository.deleteAll();
        Mockito.clearInvocations(taskEventProducer);
    }

    @Test
    void createTaskEmitsTaskCreatedEvent() throws Exception {
        String body =
                """
                {
                    "name": "New task",
                    "description": "do something",
                    "checklistItems": ["first item"]
                }
                """;

        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());

        verify(taskEventProducer).sendTaskCreated(any(NotificationCreateDTO.class));
    }

    @Test
    void createTaskDoesNotEmitUpdateOrDeleteEvent() throws Exception {
        String body =
                """
                {
                    "name": "New task",
                    "description": "do something"
                }
                """;

        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());

        verify(taskEventProducer, never()).sendTaskUpdated(any(NotificationCreateDTO.class));
        verify(taskEventProducer, never()).sendTaskDeleted(any(NotificationCreateDTO.class));
    }

    @Test
    void updateTaskEmitsTaskUpdatedEvent() throws Exception {
        Long taskId = taskRepository.save(newTask("Existing task", "desc", "TODO")).getId();
        String body =
                """
                {
                    "name": "Updated name",
                    "description": "updated description",
                    "status": "DONE"
                }
                """;

        mockMvc.perform(
                        put("/api/tasks/{id}", taskId)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                .andExpect(status().isOk());

        verify(taskEventProducer).sendTaskUpdated(any(NotificationCreateDTO.class));
    }

    @Test
    void updateTaskDoesNotEmitCreateOrDeleteEvent() throws Exception {
        Long taskId = taskRepository.save(newTask("Existing task", "desc", "TODO")).getId();
        String body =
                """
                {
                    "name": "Updated name",
                    "description": "updated description",
                    "status": "DONE"
                }
                """;

        mockMvc.perform(
                        put("/api/tasks/{id}", taskId)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                .andExpect(status().isOk());

        verify(taskEventProducer, never()).sendTaskCreated(any(NotificationCreateDTO.class));
        verify(taskEventProducer, never()).sendTaskDeleted(any(NotificationCreateDTO.class));
    }

    @Test
    void deleteTaskEmitsTaskDeletedEvent() throws Exception {
        Long taskId = taskRepository.save(newTask("To be deleted", "desc", "TODO")).getId();

        mockMvc.perform(delete("/api/tasks/{id}", taskId)).andExpect(status().isNoContent());

        verify(taskEventProducer).sendTaskDeleted(any(NotificationCreateDTO.class));
    }

    @Test
    void deleteTaskDoesNotEmitCreateOrUpdateEvent() throws Exception {
        Long taskId = taskRepository.save(newTask("To be deleted", "desc", "TODO")).getId();

        mockMvc.perform(delete("/api/tasks/{id}", taskId)).andExpect(status().isNoContent());

        verify(taskEventProducer, never()).sendTaskCreated(any(NotificationCreateDTO.class));
        verify(taskEventProducer, never()).sendTaskUpdated(any(NotificationCreateDTO.class));
    }

    @Test
    void deleteNonExistentTaskDoesNotEmitEvent() throws Exception {
        mockMvc.perform(delete("/api/tasks/{id}", 999L)).andExpect(status().isNotFound());

        verify(taskEventProducer, never()).sendTaskDeleted(any(NotificationCreateDTO.class));
    }

    @Test
    void getTasksDoesNotEmitAnyEvent() throws Exception {
        mockMvc.perform(get("/api/tasks")).andExpect(status().isOk());

        verify(taskEventProducer, never()).sendTaskCreated(any(NotificationCreateDTO.class));
        verify(taskEventProducer, never()).sendTaskUpdated(any(NotificationCreateDTO.class));
        verify(taskEventProducer, never()).sendTaskDeleted(any(NotificationCreateDTO.class));
    }

    private com.taskwell.task.entity.Task newTask(String name, String description, String status) {
        com.taskwell.task.entity.Task task = new com.taskwell.task.entity.Task();

        task.setName(name);
        task.setDescription(description);
        task.setStatus(status);

        return taskRepository.save(task);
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
