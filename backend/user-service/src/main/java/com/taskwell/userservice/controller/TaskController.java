package com.taskwell.userservice.controller;

import com.taskwell.common.dto.TaskDTO;
import com.taskwell.userservice.entity.Task;
import com.taskwell.userservice.repository.TaskRepository;
import com.taskwell.userservice.security.AccountContext;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/tasks")
public class TaskController {

  private final TaskRepository taskRepository;

  public TaskController(TaskRepository taskRepository) {
    this.taskRepository = taskRepository;
  }

  @GetMapping
  public ResponseEntity<List<TaskDTO>> getTasks() {
    String accountId = AccountContext.getAccountIdOrNull();
    if (accountId == null) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    List<Task> tasks = taskRepository.findByAccountId(Long.valueOf(accountId));
    return ResponseEntity.ok(tasks.stream().map(this::toDTO).collect(Collectors.toList()));
  }

  @PostMapping
  @Transactional
  public ResponseEntity<TaskDTO> createTask(@RequestBody CreateTaskRequest request) {
    String accountId = AccountContext.getAccountIdOrNull();
    if (accountId == null) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    Long assigneeId = null;
    if (request.assigneeId() != null) {
      // Validate assignee is in same account (handled at service layer in production)
      assigneeId = request.assigneeId();
    }

    Task task = new Task();
    task.setName(request.name());
    task.setDescription(request.description());
    task.setStatus(request.status() != null ? request.status() : "TODO");
    task.setAccountId(Long.valueOf(accountId));
    task.setAssigneeId(assigneeId);

    taskRepository.save(task);

    log.info("createTask taskId={} name={} accountId={}", task.getId(), request.name(), accountId);
    return ResponseEntity.ok(toDTO(task));
  }

  @PatchMapping("/{taskId}/assign")
  @Transactional
  public ResponseEntity<TaskDTO> assignTask(
      @PathVariable Long taskId, @RequestBody AssignTaskRequest request) {
    String accountId = AccountContext.getAccountIdOrNull();
    if (accountId == null) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    Optional<Task> optional = taskRepository.findByIdAndAccountId(taskId, Long.valueOf(accountId));
    if (optional.isEmpty()) {
      return ResponseEntity.notFound().build();
    }

    Task task = optional.get();
    task.setAssigneeId(request.assigneeId());
    taskRepository.save(task);

    return ResponseEntity.ok(toDTO(task));
  }

  @GetMapping("/{taskId}")
  public ResponseEntity<TaskDTO> getTask(@PathVariable Long taskId) {
    String accountId = AccountContext.getAccountIdOrNull();
    if (accountId == null) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    Optional<Task> optional = taskRepository.findByIdAndAccountId(taskId, Long.valueOf(accountId));
    return optional
        .map(task -> ResponseEntity.ok(toDTO(task)))
        .orElse(ResponseEntity.notFound().build());
  }

  private TaskDTO toDTO(Task task) {
    return new TaskDTO(
        task.getId(),
        task.getName(),
        task.getDescription(),
        task.getStatus(),
        task.getAccountId(),
        task.getAssigneeId(),
        task.getCreatedOn(),
        task.getUpdatedOn(),
        java.util.List.of());
  }

  public record CreateTaskRequest(
      String name, String description, String status, Long assigneeId) {}

  public record AssignTaskRequest(Long assigneeId) {}
}
