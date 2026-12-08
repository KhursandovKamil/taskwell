package com.taskwell.task.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.security.JwtTestContextInitializer;
import com.taskwell.task.test.MigrationUtil;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(classes = TaskServiceApplication.class)
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
@Transactional
class TaskRepositoryTest {

  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private TaskRepository taskRepository;
  @Autowired private ChecklistItemRepository checklistItemRepository;

  @BeforeEach
  void setUp() throws Exception {
    jdbcTemplate.execute("DROP TABLE IF EXISTS checklist_items");
    jdbcTemplate.execute("DROP TABLE IF EXISTS tasks");
    MigrationUtil.apply(jdbcTemplate, "V1__create_tasks_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_checklist_items_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V3__create_audit_log_table.sql");
  }

  @Test
  void shouldSaveTaskWithChecklistItems() {
    Task task = new Task();

    task.setName("Task");
    task.setDescription("description");
    task.setStatus("TODO");
    task.setAccountId(1L);

    ChecklistItem item1 = new ChecklistItem();

    item1.setTitle("first");
    item1.setCompleted(false);
    item1.setTask(task);

    ChecklistItem item2 = new ChecklistItem();

    item2.setTitle("second");
    item2.setCompleted(true);
    item2.setTask(task);
    task.setChecklistItems(List.of(item1, item2));

    Task saved = taskRepository.save(task);

    assertThat(saved.getId()).isNotNull();

    Task found = taskRepository.findById(saved.getId()).orElseThrow();

    assertThat(found.getName()).isEqualTo("Task");
    assertThat(found.getChecklistItems()).hasSize(2);
    assertThat(found.getChecklistItems().get(0).getTitle()).isEqualTo("first");
    assertThat(found.getChecklistItems().get(1).isCompleted()).isTrue();
  }

  @Test
  void shouldDeleteTaskAndCascadeChecklistItems() {
    Task task = new Task();

    task.setName("Task");
    task.setStatus("TODO");
    task.setAccountId(1L);

    ChecklistItem item = new ChecklistItem();

    item.setTitle("item");
    item.setCompleted(false);
    item.setTask(task);
    task.setChecklistItems(List.of(item));

    Task saved = taskRepository.save(task);
    Long taskId = saved.getId();

    taskRepository.delete(saved);
    taskRepository.flush();

    assertThat(taskRepository.findById(taskId)).isEmpty();
    assertThat(checklistItemRepository.findByTaskId(taskId)).isEmpty();
  }
}
