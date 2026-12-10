package com.taskwell.task.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.taskwell.common.dto.ChecklistItemDTO;
import com.taskwell.common.dto.TaskDTO;
import com.taskwell.common.dto.TaskListDTO;
import com.taskwell.common.security.AccountContext;
import com.taskwell.task.cache.TaskCache;
import com.taskwell.task.client.UserLookupFailedException;
import com.taskwell.task.client.UserServiceClient;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.exception.InvalidAssigneeException;
import com.taskwell.task.exception.TaskAccessDeniedException;
import com.taskwell.task.repository.TaskRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

  @Mock private TaskRepository taskRepository;
  @Mock private TaskEntityMapper mapper;
  @Mock private UserServiceClient userServiceClient;
  @Mock private TaskCache taskCache;
  @Mock private PlatformTransactionManager transactionManager;
  @InjectMocks private TaskService taskService;
  private Task task;

  @BeforeEach
  void setUp() {
    AccountContext.set("1", "5", "OWNER", "USER");
    task = new Task();
    task.setId(1L);
    task.setName("Task");
    task.setDescription("description");
    task.setStatus("TODO");
    task.setAccountId(1L);
  }

  @AfterEach
  void tearDown() {
    AccountContext.clear();
  }

  @Test
  void createTaskShouldPersistTaskWithChecklistItems() {
    TaskCreateDTO createDTO = new TaskCreateDTO("New task", "desc", List.of("a", "b"), null, null);
    Task taskWithItems = new Task();

    taskWithItems.setName("New task");
    taskWithItems.setDescription("desc");

    ChecklistItem itemA = new ChecklistItem();

    itemA.setTitle("a");
    itemA.setCompleted(false);

    ChecklistItem itemB = new ChecklistItem();

    itemB.setTitle("b");
    itemB.setCompleted(false);
    taskWithItems.setChecklistItems(List.of(itemA, itemB));

    when(mapper.toEntity(createDTO)).thenReturn(taskWithItems);
    when(taskRepository.save(any(Task.class)))
        .thenAnswer(invocation -> {
          Task saved = invocation.getArgument(0);
          saved.setId(42L);
          return saved;
        });
    when(mapper.toDTO(any(Task.class)))
        .thenAnswer(invocation -> {
          Task saved = invocation.getArgument(0);
          List<ChecklistItemDTO> itemDtos =
              saved.getChecklistItems().stream()
                  .map(item ->
                      new ChecklistItemDTO(
                          item.getId(),
                          item.getTitle(),
                          item.isCompleted(),
                          item.getInsertedOn(),
                          item.getUpdatedOn()))
                  .toList();
          return new TaskDTO(
              saved.getId(),
              saved.getName(),
              saved.getDescription(),
              saved.getStatus(),
              null,
              null,
              saved.getInsertedOn(),
              saved.getUpdatedOn(),
              itemDtos);
        });

    TaskDTO result = taskService.createTask(createDTO);

    assertThat(result.name()).isEqualTo("New task");
    assertThat(result.status()).isEqualTo("TODO");
    assertThat(result.checklistItems()).hasSize(2);
    assertThat(result.checklistItems().get(0).title()).isEqualTo("a");
    assertThat(result.checklistItems().get(0).completed()).isFalse();

    verify(taskRepository).save(any(Task.class));
  }

  @Test
  void createTaskShouldTakeAccountIdFromAuthenticatedContextWhenBodyOmitsIt() {
    AccountContext.set("8", "8", "OWNER", "ACCOUNT");
    TaskCreateDTO createDTO = new TaskCreateDTO("test", null, List.of(), null, null);
    when(mapper.toEntity(createDTO)).thenReturn(new Task());
    when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

    taskService.createTask(createDTO);

    org.mockito.ArgumentCaptor<Task> captor = org.mockito.ArgumentCaptor.forClass(Task.class);
    verify(taskRepository).save(captor.capture());
    assertThat(captor.getValue().getAccountId()).isEqualTo(8L);
    assertThat(captor.getValue().getStatus()).isEqualTo("TODO");
  }

  @Test
  void createTaskShouldDefaultAssigneeToAuthenticatedSubjectWhenNull() {
    AccountContext.set("8", "8", "OWNER", "ACCOUNT");
    TaskCreateDTO createDTO = new TaskCreateDTO("test", null, List.of(), null, null);
    when(mapper.toEntity(createDTO)).thenReturn(new Task());
    when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

    taskService.createTask(createDTO);

    org.mockito.ArgumentCaptor<Task> captor = org.mockito.ArgumentCaptor.forClass(Task.class);
    verify(taskRepository).save(captor.capture());
    assertThat(captor.getValue().getAssigneeId()).isEqualTo(8L);
  }

  @Test
  void createTaskShouldRejectNullAssigneeWhenSubjectNotNumeric() {
    AccountContext.set("8", "abc", "OWNER", "ACCOUNT");
    TaskCreateDTO createDTO = new TaskCreateDTO("test", null, List.of(), null, null);

    assertThatThrownBy(() -> taskService.createTask(createDTO))
        .isInstanceOf(InvalidAssigneeException.class);
    verify(taskRepository, never()).save(any(Task.class));
  }

  @Test
  void createTaskShouldRejectNullAssigneeWhenSubjectMissing() {
    AccountContext.set("8", null, "OWNER", "ACCOUNT");
    TaskCreateDTO createDTO = new TaskCreateDTO("test", null, List.of(), null, null);

    assertThatThrownBy(() -> taskService.createTask(createDTO))
        .isInstanceOf(InvalidAssigneeException.class);
    verify(taskRepository, never()).save(any(Task.class));
  }

  @Test
  void createTaskShouldAcceptBodyAccountIdMatchingContext() {
    TaskCreateDTO createDTO = new TaskCreateDTO("test", null, null, 1L, null);
    when(mapper.toEntity(createDTO)).thenReturn(new Task());
    when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

    taskService.createTask(createDTO);

    org.mockito.ArgumentCaptor<Task> captor = org.mockito.ArgumentCaptor.forClass(Task.class);
    verify(taskRepository).save(captor.capture());
    assertThat(captor.getValue().getAccountId()).isEqualTo(1L);
  }

  @Test
  void createTaskShouldRejectBodyAccountIdDifferentFromContext() {
    TaskCreateDTO createDTO = new TaskCreateDTO("test", null, null, 2L, null);

    assertThatThrownBy(() -> taskService.createTask(createDTO))
        .isInstanceOf(TaskAccessDeniedException.class);
    verify(taskRepository, never()).save(any(Task.class));
  }

  @Test
  void createTaskShouldRejectWhenNoAccountInContext() {
    AccountContext.clear();
    TaskCreateDTO createDTO = new TaskCreateDTO("test", null, null, null, null);

    assertThatThrownBy(() -> taskService.createTask(createDTO))
        .isInstanceOf(TaskAccessDeniedException.class);
    verify(taskRepository, never()).save(any(Task.class));
  }

  @Test
  void findByIdShouldReturnDtoWhenFound() {
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));
    when(mapper.toDTO(task))
        .thenReturn(
            new TaskDTO(1L, "Task", "description", "TODO", null, null, null, null, List.of()));

    Optional<TaskDTO> result = taskService.findById(1L);

    assertThat(result).isPresent();
    assertThat(result.get().name()).isEqualTo("Task");
  }

  @Test
  void findByIdShouldReturnEmptyWhenNotFound() {
    assertThat(taskService.findById(999L)).isEmpty();
  }

  @Test
  void updateShouldModifyTaskFields() {
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));
    when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));
    when(mapper.toDTO(any(Task.class)))
        .thenAnswer(invocation -> {
          Task saved = invocation.getArgument(0);
          return new TaskDTO(
              saved.getId(),
              saved.getName(),
              saved.getDescription(),
              saved.getStatus(),
              null,
              null,
              saved.getInsertedOn(),
              saved.getUpdatedOn(),
              List.of());
        });
    doAnswer(
            invocation -> {
              TaskUpdateDTO dto = invocation.getArgument(0);
              Task entity = invocation.getArgument(1);
              entity.setName(dto.name());
              entity.setDescription(dto.description());
              entity.setStatus(dto.status());
              return null;
            })
        .when(mapper)
        .updateEntity(any(TaskUpdateDTO.class), any(Task.class));

    TaskUpdateDTO updateDTO = new TaskUpdateDTO("Renamed", "new desc", "DONE", null, null, null);
    Optional<TaskDTO> result = taskService.update(1L, updateDTO);

    assertThat(result).isPresent();
    assertThat(result.get().name()).isEqualTo("Renamed");
    assertThat(result.get().status()).isEqualTo("DONE");
    verify(taskRepository).save(any(Task.class));
  }

  @Test
  void updateShouldReplaceChecklistItems() {
    ChecklistItem existing = new ChecklistItem();

    existing.setId(7L);
    existing.setTitle("old item");
    existing.setCompleted(false);
    task.getChecklistItems().add(existing);

    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));
    when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));
    when(mapper.toDTO(any(Task.class)))
        .thenAnswer(invocation -> {
          Task saved = invocation.getArgument(0);
          List<ChecklistItemDTO> itemDtos =
              saved.getChecklistItems().stream()
                  .map(item ->
                      new ChecklistItemDTO(
                          item.getId(),
                          item.getTitle(),
                          item.isCompleted(),
                          item.getInsertedOn(),
                          item.getUpdatedOn()))
                  .toList();
          return new TaskDTO(
              saved.getId(),
              saved.getName(),
              saved.getDescription(),
              saved.getStatus(),
              null,
              null,
              saved.getInsertedOn(),
              saved.getUpdatedOn(),
              itemDtos);
        });
    doAnswer(
            invocation -> {
              TaskUpdateDTO dto = invocation.getArgument(0);
              Task entity = invocation.getArgument(1);
              entity.setName(dto.name());
              entity.setDescription(dto.description());
              entity.setStatus(dto.status());
              return null;
            })
        .when(mapper)
        .updateEntity(any(TaskUpdateDTO.class), any(Task.class));

    TaskUpdateDTO updateDTO =
        new TaskUpdateDTO(
            "Renamed", "new desc", "DONE", List.of("first item", "second item"), null, null);

    Optional<TaskDTO> result = taskService.update(1L, updateDTO);

    assertThat(result).isPresent();
    assertThat(result.get().checklistItems()).hasSize(2);
    assertThat(result.get().checklistItems().get(0).title()).isEqualTo("first item");
    assertThat(result.get().checklistItems().get(0).completed()).isFalse();
    assertThat(result.get().checklistItems().get(1).title()).isEqualTo("second item");
  }

  @Test
  void updateShouldReturnEmptyWhenNotFound() {
    TaskUpdateDTO updateDTO = new TaskUpdateDTO("Renamed", "d", "TODO", null, null, null);

    assertThat(taskService.update(999L, updateDTO)).isEmpty();
    verify(taskRepository, never()).save(any(Task.class));
  }

  @Test
  void deleteShouldSoftDeleteTask() {
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));
    when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

    boolean deleted = taskService.delete(1L);

    assertThat(deleted).isTrue();
    assertThat(task.getIsDeleted()).isTrue();
    verify(taskRepository).save(task);
    verify(taskRepository, never()).delete(any(Task.class));
  }

  @Test
  void deleteShouldReturnFalseWhenNotFound() {
    when(taskRepository.findByIdAndIsDeletedFalse(999L)).thenReturn(Optional.empty());

    assertThat(taskService.delete(999L)).isFalse();
    verify(taskRepository, never()).delete(any(Task.class));
    verify(taskRepository, never()).save(any(Task.class));
  }

  @Test
  void findTasksShouldDelegateToRepositoryWithSpecificationAndPageable() {
    Page<Task> emptyPage = new PageImpl<>(List.of(), PageRequest.of(0, 20), 0);

    when(taskRepository.findAll(any(Specification.class), any(Pageable.class)))
        .thenReturn(emptyPage);

    Page<TaskListDTO> result = taskService.findTasks("name", "TODO", null, PageRequest.of(0, 20));

    assertThat(result).isEmpty();
    verify(taskRepository).findAll(any(Specification.class), any(Pageable.class));
  }

  @Test
  void findByIdShouldThrowWhenAccountMismatch() {
    task.setAccountId(2L);
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));

    assertThatThrownBy(() -> taskService.findById(1L))
        .isInstanceOf(TaskAccessDeniedException.class);
    verify(taskRepository, never()).save(any(Task.class));
  }

  @Test
  void updateShouldThrowWhenAccountMismatch() {
    task.setAccountId(2L);
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));
    TaskUpdateDTO updateDTO = new TaskUpdateDTO("Renamed", "d", "TODO", null, null, null);

    assertThatThrownBy(() -> taskService.update(1L, updateDTO))
        .isInstanceOf(TaskAccessDeniedException.class);
    verify(taskRepository, never()).save(any(Task.class));
  }

  @Test
  void deleteShouldThrowWhenAccountMismatch() {
    task.setAccountId(2L);
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));

    assertThatThrownBy(() -> taskService.delete(1L)).isInstanceOf(TaskAccessDeniedException.class);
    verify(taskRepository, never()).save(any(Task.class));
  }

  @Test
  void findTasksShouldReturnEmptyPageWhenNoAccountContext() {
    AccountContext.clear();

    Page<TaskListDTO> result = taskService.findTasks("name", "TODO", null, PageRequest.of(0, 20));

    assertThat(result).isEmpty();
    verify(taskRepository, never()).findAll(any(Specification.class), any(Pageable.class));
    AccountContext.set("1", "subject-1", "OWNER", "USER");
  }

  @Test
  void findByIdShouldReturnCachedTaskWithoutQueryingDatabase() {
    TaskDTO cached = taskDto(1L);
    when(taskCache.get(1L)).thenReturn(Optional.of(cached));

    assertThat(taskService.findById(1L)).contains(cached);

    verifyNoInteractions(taskRepository, mapper, transactionManager);
  }

  @Test
  void findByIdShouldRejectCachedTaskOfAnotherAccount() {
    when(taskCache.get(1L)).thenReturn(Optional.of(taskDto(2L)));

    assertThatThrownBy(() -> taskService.findById(1L))
        .isInstanceOf(TaskAccessDeniedException.class);

    verifyNoInteractions(taskRepository);
  }

  @Test
  void findByIdShouldCacheTaskLoadedFromDatabase() {
    TaskDTO dto = taskDto(1L);
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));
    when(mapper.toDTO(task)).thenReturn(dto);

    assertThat(taskService.findById(1L)).contains(dto);

    verify(taskCache).put(dto);
  }

  @Test
  void findByIdShouldUseCacheOutsideReadOnlyTransaction() {
    TaskDTO dto = taskDto(1L);
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));
    when(mapper.toDTO(task)).thenReturn(dto);
    ArgumentCaptor<TransactionDefinition> definition =
        ArgumentCaptor.forClass(TransactionDefinition.class);

    taskService.findById(1L);

    InOrder order = inOrder(taskCache, transactionManager, taskRepository, mapper);
    order.verify(taskCache).get(1L);
    order.verify(transactionManager).getTransaction(definition.capture());
    order.verify(taskRepository).findByIdAndIsDeletedFalse(1L);
    order.verify(mapper).toDTO(task);
    order.verify(transactionManager).commit(any());
    order.verify(taskCache).put(dto);
    assertThat(definition.getValue().isReadOnly()).isTrue();
  }

  @Test
  void findByIdShouldNotCacheMissingTask() {
    taskService.findById(999L);

    verify(taskCache, never()).put(any());
  }

  @Test
  void findByIdShouldNotCacheTaskOfAnotherAccount() {
    task.setAccountId(2L);
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));

    assertThatThrownBy(() -> taskService.findById(1L))
        .isInstanceOf(TaskAccessDeniedException.class);

    verify(taskCache, never()).put(any());
  }

  @Test
  void updateShouldEvictCachedTask() {
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));
    when(taskRepository.save(task)).thenReturn(task);
    when(mapper.toDTO(task)).thenReturn(taskDto(1L));

    taskService.update(1L, new TaskUpdateDTO("n", null, "DONE", null, null, null));

    verify(taskCache).evictAfterCommit(1L);
  }

  @Test
  void deleteShouldEvictCachedTask() {
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));

    taskService.delete(1L);

    verify(taskCache).evictAfterCommit(1L);
  }

  @Test
  void updateAndDeleteShouldNotEvictWhenTaskIsMissing() {
    when(taskRepository.findByIdAndIsDeletedFalse(999L)).thenReturn(Optional.empty());

    taskService.update(999L, new TaskUpdateDTO("n", null, "DONE", null, null, null));
    taskService.delete(999L);

    verifyNoInteractions(taskCache);
  }

  @Test
  void updateAndDeleteShouldNotEvictWhenAccountDiffers() {
    task.setAccountId(2L);
    when(taskRepository.findByIdAndIsDeletedFalse(1L)).thenReturn(Optional.of(task));

    assertThatThrownBy(
            () -> taskService.update(1L, new TaskUpdateDTO("n", null, "DONE", null, null, null)))
        .isInstanceOf(TaskAccessDeniedException.class);
    assertThatThrownBy(() -> taskService.delete(1L)).isInstanceOf(TaskAccessDeniedException.class);

    verifyNoInteractions(taskCache);
  }

  private TaskDTO taskDto(Long accountId) {
    return new TaskDTO(1L, "Task", "description", "TODO", accountId, 5L, null, null, List.of());
  }

  @Test
  void createTaskShouldAcceptOwnAccountIdAsAssigneeWithoutLookup() {
    TaskCreateDTO createDTO = new TaskCreateDTO("test", null, null, null, 1L);

    when(mapper.toEntity(createDTO)).thenReturn(new Task());
    when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

    taskService.createTask(createDTO);

    ArgumentCaptor<Task> captor = ArgumentCaptor.forClass(Task.class);

    verify(taskRepository).save(captor.capture());
    assertThat(captor.getValue().getAssigneeId()).isEqualTo(1L);
    verifyNoInteractions(userServiceClient);
  }

  @Test
  void createTaskShouldPropagateFailedAssigneeLookup() {
    TaskCreateDTO createDTO = new TaskCreateDTO("test", null, null, null, 7L);

    when(userServiceClient.getUser(7L))
        .thenThrow(new UserLookupFailedException(7L, HttpStatus.FORBIDDEN));

    assertThatThrownBy(() -> taskService.createTask(createDTO))
        .isInstanceOf(UserLookupFailedException.class);
    verify(taskRepository, never()).save(any(Task.class));
  }
}
