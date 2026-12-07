package com.taskwell.userservice.service;

import com.taskwell.userservice.entity.Task;
import com.taskwell.userservice.repository.TaskRepository;
import com.taskwell.userservice.repository.UserRepository;
import com.taskwell.userservice.security.AccountContext;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class TaskService {

  private final TaskRepository taskRepository;

  private final UserRepository userRepository;

  public TaskService(TaskRepository taskRepository, UserRepository userRepository) {
    this.taskRepository = taskRepository;
    this.userRepository = userRepository;
  }

  public List<Task> getTasks() {
    Long accountId = currentAccountId();
    return taskRepository.findAll(TaskSpecifications.byAccountId(accountId));
  }

  @Transactional
  public Task createTask(String name, String description, String status, Long assigneeId) {
    Long accountId = currentAccountId();
    validateAssignee(assigneeId, accountId);
    Task task = new Task();
    task.setName(name);
    task.setDescription(description);
    task.setStatus(status != null ? status : "TODO");
    task.setAccountId(accountId);
    task.setAssigneeId(assigneeId);
    Task saved = taskRepository.save(task);
    log.info("createTask taskId={} name={} accountId={}", saved.getId(), name, accountId);
    return saved;
  }

  @Transactional
  public Task assignTask(Long taskId, Long assigneeId) {
    Long accountId = currentAccountId();
    validateAssignee(assigneeId, accountId);
    Task task =
        taskRepository
            .findByIdAndAccountId(taskId, accountId)
            .orElseThrow(() -> new EntityNotFoundException("Task not found"));
    task.setAssigneeId(assigneeId);
    return taskRepository.save(task);
  }

  public Task getTask(Long taskId) {
    Long accountId = currentAccountId();
    return taskRepository
        .findByIdAndAccountId(taskId, accountId)
        .orElseThrow(() -> new EntityNotFoundException("Task not found"));
  }

  private Long currentAccountId() {
    String accountId = AccountContext.getAccountIdOrNull();
    if (accountId == null) {
      throw new AccessDeniedException("Account context is missing");
    }
    try {
      return Long.parseLong(accountId);
    } catch (NumberFormatException e) {
      throw new AccessDeniedException("Invalid account id: " + accountId);
    }
  }

  private void validateAssignee(Long assigneeId, Long accountId) {
    if (assigneeId == null) {
      return;
    }
    userRepository
        .findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(assigneeId, accountId)
        .orElseThrow(
            () -> new AccessDeniedException("Assignee must be a user in the same account"));
  }
}
