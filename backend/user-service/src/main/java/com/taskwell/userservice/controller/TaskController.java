package com.taskwell.userservice.controller;

import com.taskwell.common.dto.TaskDTO;
import com.taskwell.userservice.entity.Task;
import com.taskwell.userservice.service.TaskService;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/tasks")
public class TaskController {

  private final TaskService taskService;

  public TaskController(TaskService taskService) {
    this.taskService = taskService;
  }

  @GetMapping
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<List<TaskDTO>> getTasks() {
    List<Task> tasks = taskService.getTasks();
    return ResponseEntity.ok(tasks.stream().map(this::toDTO).collect(Collectors.toList()));
  }

  @PostMapping
  @Transactional
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<TaskDTO> createTask(@RequestBody CreateTaskRequest request) {
    Task task =
        taskService.createTask(
            request.name(), request.description(), request.status(), request.assigneeId());
    return ResponseEntity.ok(toDTO(task));
  }

  @PatchMapping("/{taskId}/assign")
  @Transactional
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<TaskDTO> assignTask(
      @PathVariable Long taskId, @RequestBody AssignTaskRequest request) {
    Task task = taskService.assignTask(taskId, request.assigneeId());
    return ResponseEntity.ok(toDTO(task));
  }

  @GetMapping("/{taskId}")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<TaskDTO> getTask(@PathVariable Long taskId) {
    Task task = taskService.getTask(taskId);
    return ResponseEntity.ok(toDTO(task));
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<Void> handleAccessDenied(AccessDeniedException ex) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
  }

  @ExceptionHandler(EntityNotFoundException.class)
  public ResponseEntity<Void> handleNotFound(EntityNotFoundException ex) {
    return ResponseEntity.notFound().build();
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
        List.of());
  }

  public record CreateTaskRequest(
      String name, String description, String status, Long assigneeId) {}

  public record AssignTaskRequest(Long assigneeId) {}
}
