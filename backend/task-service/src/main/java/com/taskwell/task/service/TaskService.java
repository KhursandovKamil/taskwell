package com.taskwell.task.service;

import com.taskwell.common.dto.TaskDTO;
import com.taskwell.common.dto.TaskListDTO;
import com.taskwell.task.client.UserClientResponse;
import com.taskwell.task.client.UserNotFoundException;
import com.taskwell.task.client.UserServiceClient;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.exception.InvalidAssigneeException;
import com.taskwell.task.repository.TaskRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class TaskService {

  private static final String DEFAULT_STATUS = "TODO";
  private final TaskRepository taskRepository;
  private final TaskEntityMapper mapper;
  private final UserServiceClient userServiceClient;

  public TaskService(
      TaskRepository taskRepository, TaskEntityMapper mapper, UserServiceClient userServiceClient) {
    this.taskRepository = taskRepository;
    this.mapper = mapper;
    this.userServiceClient = userServiceClient;
  }

  @Transactional(readOnly = true)
  public Page<TaskListDTO> findTasks(
      String name, String status, LocalDate insertedOn, Pageable pageable) {
    Pageable sortPageable = pageable;

    if (sortPageable.getSort().isUnsorted()) {
      sortPageable =
          org.springframework.data.domain.PageRequest.of(
              sortPageable.getPageNumber(),
              sortPageable.getPageSize(),
              org.springframework.data.domain.Sort.by("name").ascending());
    }

    Specification<Task> spec =
        (root, query, criteriaBuilder) -> criteriaBuilder.isFalse(root.get("isDeleted"));

    if (name != null && !name.isBlank()) {
      String pattern = "%" + name.toLowerCase() + "%";

      spec =
          spec.and((root, query, criteriaBuilder) ->
              criteriaBuilder.like(criteriaBuilder.lower(root.get("name")), pattern));
    }

    if (status != null && !status.isBlank()) {
      spec =
          spec.and(
              (root, query, criteriaBuilder) -> criteriaBuilder.equal(root.get("status"), status));
    }

    if (insertedOn != null) {
      LocalDateTime start = insertedOn.atStartOfDay();
      LocalDateTime end = start.plusDays(1);
      spec =
          spec.and((root, query, criteriaBuilder) ->
              criteriaBuilder.between(root.get("insertedOn"), start, end));
    }

    return taskRepository.findAll(spec, sortPageable).map(mapper::toListDTO);
  }

  @Transactional
  public TaskDTO createTask(TaskCreateDTO createDTO) {
    validateAssignee(createDTO.assigneeId(), createDTO.accountId());

    Task task = mapper.toEntity(createDTO);

    task.setStatus(DEFAULT_STATUS);

    List<ChecklistItem> items = new ArrayList<>();

    if (createDTO.checklistItems() != null) {
      for (String title : createDTO.checklistItems()) {
        ChecklistItem item = new ChecklistItem();

        item.setTitle(title);
        item.setCompleted(false);
        item.setTask(task);
        items.add(item);
      }
    }

    task.setChecklistItems(items);

    Task saved = taskRepository.save(task);

    return mapper.toDTO(saved);
  }

  @Transactional(readOnly = true)
  public Optional<TaskDTO> findById(Long id) {
    return taskRepository.findByIdAndIsDeletedFalse(id).map(mapper::toDTO);
  }

  @Transactional
  public Optional<TaskDTO> update(Long id, TaskUpdateDTO updateDTO) {
    return taskRepository
        .findByIdAndIsDeletedFalse(id)
        .map(task -> {
          mapper.updateEntity(updateDTO, task);

          if (updateDTO.accountId() != null) {
            task.setAccountId(updateDTO.accountId());
          }

          if (updateDTO.assigneeId() != null) {
            validateAssignee(updateDTO.assigneeId(), task.getAccountId());
            task.setAssigneeId(updateDTO.assigneeId());
          }

          replaceChecklistItems(task, updateDTO.checklistItems());
          Task saved = taskRepository.save(task);

          return mapper.toDTO(saved);
        });
  }

  private void replaceChecklistItems(Task task, List<String> titles) {
    if (titles == null) {
      return;
    }

    List<ChecklistItem> current = task.getChecklistItems();

    current.clear();

    for (String title : titles) {
      ChecklistItem item = new ChecklistItem();

      item.setTitle(title);
      item.setCompleted(false);
      item.setTask(task);
      current.add(item);
    }
  }

  @Transactional
  public boolean delete(Long id) {
    return taskRepository
        .findByIdAndIsDeletedFalse(id)
        .map(task -> {
          task.setIsDeleted(true);
          taskRepository.save(task);
          log.info("Soft-deleted task taskId={}", id);
          return true;
        })
        .orElse(false);
  }

  private void validateAssignee(Long assigneeId, Long accountId) {
    if (assigneeId == null) {
      return;
    }

    UserClientResponse user;

    try {
      user = userServiceClient.getUser(assigneeId);
    } catch (UserNotFoundException ex) {
      throw new InvalidAssigneeException("Unknown user: " + assigneeId);
    }

    if (Boolean.TRUE.equals(user.isDeleted())) {
      throw new InvalidAssigneeException("User is deleted: " + assigneeId);
    }

    if (accountId == null || !accountId.equals(user.parentId())) {
      throw new InvalidAssigneeException(
          "User " + assigneeId + " does not belong to account " + accountId);
    }
  }
}
