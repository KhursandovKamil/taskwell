package com.taskwell.task.service;

import com.taskwell.common.dto.TaskDTO;
import com.taskwell.common.dto.TaskListDTO;
import com.taskwell.common.security.AccountContext;
import com.taskwell.task.cache.TaskCache;
import com.taskwell.task.client.UserClientResponse;
import com.taskwell.task.client.UserNotFoundException;
import com.taskwell.task.client.UserServiceClient;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.exception.InvalidAssigneeException;
import com.taskwell.task.exception.TaskAccessDeniedException;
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
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Slf4j
@Service
public class TaskService {

  private static final String DEFAULT_STATUS = "TODO";
  private final TaskRepository taskRepository;
  private final TaskEntityMapper mapper;
  private final UserServiceClient userServiceClient;
  private final TaskCache taskCache;
  private final TransactionTemplate readOnlyTransaction;

  public TaskService(
      TaskRepository taskRepository,
      TaskEntityMapper mapper,
      UserServiceClient userServiceClient,
      TaskCache taskCache,
      PlatformTransactionManager transactionManager) {
    this.taskRepository = taskRepository;
    this.mapper = mapper;
    this.userServiceClient = userServiceClient;
    this.taskCache = taskCache;
    this.readOnlyTransaction = new TransactionTemplate(transactionManager);
    this.readOnlyTransaction.setReadOnly(true);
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

    Long accountId = parseAccountId(AccountContext.getAccountIdOrNull());
    if (accountId == null) {
      return Page.empty(pageable);
    }

    Specification<Task> spec =
        (root, query, criteriaBuilder) ->
            criteriaBuilder.and(
                criteriaBuilder.isFalse(root.get("isDeleted")),
                criteriaBuilder.equal(root.get("accountId"), accountId));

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
    Long accountId = resolveCreateAccountId(createDTO.accountId());

    Long assigneeId = createDTO.assigneeId();

    if (assigneeId == null) {
      assigneeId = parseAccountId(AccountContext.getSubjectIdOrNull());
      if (assigneeId == null) {
        throw new InvalidAssigneeException("Assignee is required and cannot be derived from token");
      }
    } else {
      validateAssignee(assigneeId, accountId);
    }

    Task task = mapper.toEntity(createDTO);

    task.setAccountId(accountId);
    task.setAssigneeId(assigneeId);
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

  public Optional<TaskDTO> findById(Long id) {
    Optional<TaskDTO> cached = taskCache.get(id);

    if (cached.isPresent()) {
      requireSameAccount(cached.get().accountId());
      return cached;
    }

    Optional<TaskDTO> loaded = readOnlyTransaction.execute(status -> loadForCurrentAccount(id));

    loaded.ifPresent(taskCache::put);

    return loaded;
  }

  private Optional<TaskDTO> loadForCurrentAccount(Long id) {
    return taskRepository
        .findByIdAndIsDeletedFalse(id)
        .map(task -> {
          requireSameAccount(task.getAccountId());
          return mapper.toDTO(task);
        });
  }

  @Transactional
  public Optional<TaskDTO> update(Long id, TaskUpdateDTO updateDTO) {
    return taskRepository
        .findByIdAndIsDeletedFalse(id)
        .map(task -> {
          requireSameAccount(task.getAccountId());

          if (updateDTO.accountId() != null && !updateDTO.accountId().equals(task.getAccountId())) {
            throw new TaskAccessDeniedException("Cannot move task to another account");
          }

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

          taskCache.evictAfterCommit(id);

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
          requireSameAccount(task.getAccountId());
          task.setIsDeleted(true);
          taskRepository.save(task);
          taskCache.evictAfterCommit(id);
          log.info("Soft-deleted task taskId={}", id);
          return true;
        })
        .orElse(false);
  }

  private Long resolveCreateAccountId(Long requestedAccountId) {
    Long accountId = parseAccountId(AccountContext.getAccountIdOrNull());
    if (accountId == null) {
      throw new TaskAccessDeniedException("Authenticated account is required");
    }
    if (requestedAccountId != null && !requestedAccountId.equals(accountId)) {
      throw new TaskAccessDeniedException("Cannot create task in another account");
    }
    return accountId;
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

  private void requireSameAccount(Long taskAccountId) {
    Long accountId = parseAccountId(AccountContext.getAccountIdOrNull());
    if (accountId == null || !accountId.equals(taskAccountId)) {
      throw new TaskAccessDeniedException("Task belongs to a different account");
    }
  }

  private Long parseAccountId(String accountId) {
    if (accountId == null) {
      return null;
    }
    try {
      return Long.valueOf(accountId);
    } catch (NumberFormatException e) {
      log.warn("Unparseable numeric claim value={}", accountId);
      return null;
    }
  }
}
