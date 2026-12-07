package com.taskwell.userservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.taskwell.userservice.entity.Role;
import com.taskwell.userservice.entity.Task;
import com.taskwell.userservice.entity.User;
import com.taskwell.userservice.repository.TaskRepository;
import com.taskwell.userservice.repository.UserRepository;
import com.taskwell.userservice.security.AccountContext;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;

class TaskServiceTest {

  private TaskRepository taskRepository;

  private UserRepository userRepository;

  private TaskService taskService;

  @BeforeEach
  void setUp() {
    taskRepository = mock(TaskRepository.class);
    userRepository = mock(UserRepository.class);
    taskService = new TaskService(taskRepository, userRepository);
    AccountContext.clear();
  }

  private void context(String role, String accountId, String subjectId, String type) {
    AccountContext.set(accountId, subjectId, role, type);
  }

  private Task task(Long id, Long accountId) {
    Task task = new Task();
    task.setId(id);
    task.setAccountId(accountId);
    task.setName("task");
    task.setStatus("TODO");
    return task;
  }

  private User user(Long id, Long parentId, Role role) {
    User user = new User();
    user.setId(id);
    user.setParentId(parentId);
    user.setRole(role);
    return user;
  }

  @Test
  void getTasksShouldFilterByCurrentAccount() {
    context("USER", "1", "2", "USER");
    when(taskRepository.findAll(any(Specification.class))).thenReturn(List.of(task(7L, 1L)));

    List<Task> result = taskService.getTasks();

    assertThat(result).hasSize(1);
    assertThat(result.get(0).getAccountId()).isEqualTo(1L);
  }

  @Test
  void getTasksShouldRejectMissingAccountContext() {
    context("USER", null, "2", "USER");

    assertThatThrownBy(() -> taskService.getTasks()).isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void createTaskShouldSetAccountIdFromContext() {
    context("USER", "1", "2", "USER");
    when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

    Task result = taskService.createTask("name", "desc", "TODO", null);

    assertThat(result.getAccountId()).isEqualTo(1L);
    assertThat(result.getAssigneeId()).isNull();
  }

  @Test
  void createTaskShouldValidateAssigneeInSameAccount() {
    context("USER", "1", "2", "USER");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.empty());

    assertThatThrownBy(() -> taskService.createTask("name", "desc", "TODO", 5L))
        .isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void createTaskShouldAcceptNullAssignee() {
    context("USER", "1", "2", "USER");
    when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

    Task result = taskService.createTask("name", "desc", "TODO", null);

    assertThat(result.getAssigneeId()).isNull();
  }

  @Test
  void assignTaskShouldUpdateTaskInCurrentAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.of(user(5L, 1L, Role.USER)));
    when(taskRepository.findByIdAndAccountId(7L, 1L)).thenReturn(Optional.of(task(7L, 1L)));
    when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

    Task result = taskService.assignTask(7L, 5L);

    assertThat(result.getAssigneeId()).isEqualTo(5L);
  }

  @Test
  void assignTaskShouldRejectTaskInOtherAccount() {
    context("USER", "1", "2", "USER");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.of(user(5L, 1L, Role.USER)));
    when(taskRepository.findByIdAndAccountId(7L, 1L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> taskService.assignTask(7L, 5L))
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void assignTaskShouldValidateAssigneeInSameAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(taskRepository.findByIdAndAccountId(7L, 1L)).thenReturn(Optional.of(task(7L, 1L)));
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.empty());

    assertThatThrownBy(() -> taskService.assignTask(7L, 5L))
        .isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void getTaskShouldReturnTaskInCurrentAccount() {
    context("USER", "1", "2", "USER");
    when(taskRepository.findByIdAndAccountId(7L, 1L)).thenReturn(Optional.of(task(7L, 1L)));

    Task result = taskService.getTask(7L);

    assertThat(result.getId()).isEqualTo(7L);
  }

  @Test
  void getTaskShouldRejectTaskInOtherAccount() {
    context("USER", "1", "2", "USER");
    when(taskRepository.findByIdAndAccountId(7L, 1L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> taskService.getTask(7L)).isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void getTaskShouldRejectMissingAccountContext() {
    context("USER", null, "2", "USER");

    assertThatThrownBy(() -> taskService.getTask(7L)).isInstanceOf(AccessDeniedException.class);
  }
}
