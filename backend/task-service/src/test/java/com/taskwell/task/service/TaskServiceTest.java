package com.taskwell.task.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskwell.common.dto.ChecklistItemDTO;
import com.taskwell.common.dto.TaskDTO;
import com.taskwell.common.dto.TaskListDTO;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.repository.TaskRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock private TaskRepository taskRepository;
    @Mock private TaskEntityMapper mapper;
    @InjectMocks private TaskService taskService;
    private Task task;

    @BeforeEach
    void setUp() {
        task = new Task();
        task.setId(1L);
        task.setName("Task");
        task.setDescription("description");
        task.setStatus("TODO");
    }

    @Test
    void createTaskShouldPersistTaskWithChecklistItems() {
        TaskCreateDTO createDTO = new TaskCreateDTO("New task", "desc", List.of("a", "b"));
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
                .thenAnswer(
                        invocation -> {
                            Task saved = invocation.getArgument(0);
                            saved.setId(42L);
                            return saved;
                        });
        when(mapper.toDTO(any(Task.class)))
                .thenAnswer(
                        invocation -> {
                            Task saved = invocation.getArgument(0);
                            List<ChecklistItemDTO> itemDtos =
                                    saved.getChecklistItems().stream()
                                            .map(
                                                    item ->
                                                            new ChecklistItemDTO(
                                                                    item.getId(),
                                                                    item.getTitle(),
                                                                    item.isCompleted(),
                                                                    item.getCreatedOn(),
                                                                    item.getUpdatedOn()))
                                            .toList();
                            return new TaskDTO(
                                    saved.getId(),
                                    saved.getName(),
                                    saved.getDescription(),
                                    saved.getStatus(),
                                    saved.getCreatedOn(),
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
    void findByIdShouldReturnDtoWhenFound() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(task));
        when(mapper.toDTO(task))
                .thenReturn(new TaskDTO(1L, "Task", "description", "TODO", null, null, List.of()));

        Optional<TaskDTO> result = taskService.findById(1L);

        assertThat(result).isPresent();
        assertThat(result.get().name()).isEqualTo("Task");
    }

    @Test
    void findByIdShouldReturnEmptyWhenNotFound() {
        when(taskRepository.findById(999L)).thenReturn(Optional.empty());

        assertThat(taskService.findById(999L)).isEmpty();
    }

    @Test
    void updateShouldModifyTaskFields() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(task));
        when(taskRepository.save(any(Task.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(mapper.toDTO(any(Task.class)))
                .thenAnswer(
                        invocation -> {
                            Task saved = invocation.getArgument(0);
                            return new TaskDTO(
                                    saved.getId(),
                                    saved.getName(),
                                    saved.getDescription(),
                                    saved.getStatus(),
                                    saved.getCreatedOn(),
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

        TaskUpdateDTO updateDTO = new TaskUpdateDTO("Renamed", "new desc", "DONE", null);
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

        when(taskRepository.findById(1L)).thenReturn(Optional.of(task));
        when(taskRepository.save(any(Task.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(mapper.toDTO(any(Task.class)))
                .thenAnswer(
                        invocation -> {
                            Task saved = invocation.getArgument(0);
                            List<ChecklistItemDTO> itemDtos =
                                    saved.getChecklistItems().stream()
                                            .map(
                                                    item ->
                                                            new ChecklistItemDTO(
                                                                    item.getId(),
                                                                    item.getTitle(),
                                                                    item.isCompleted(),
                                                                    item.getCreatedOn(),
                                                                    item.getUpdatedOn()))
                                            .toList();
                            return new TaskDTO(
                                    saved.getId(),
                                    saved.getName(),
                                    saved.getDescription(),
                                    saved.getStatus(),
                                    saved.getCreatedOn(),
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
                        "Renamed", "new desc", "DONE", List.of("first item", "second item"));

        Optional<TaskDTO> result = taskService.update(1L, updateDTO);

        assertThat(result).isPresent();
        assertThat(result.get().checklistItems()).hasSize(2);
        assertThat(result.get().checklistItems().get(0).title()).isEqualTo("first item");
        assertThat(result.get().checklistItems().get(0).completed()).isFalse();
        assertThat(result.get().checklistItems().get(1).title()).isEqualTo("second item");
    }

    @Test
    void updateShouldReturnEmptyWhenNotFound() {
        when(taskRepository.findById(999L)).thenReturn(Optional.empty());

        TaskUpdateDTO updateDTO = new TaskUpdateDTO("Renamed", "d", "TODO", null);

        assertThat(taskService.update(999L, updateDTO)).isEmpty();
        verify(taskRepository, never()).save(any(Task.class));
    }

    @Test
    void deleteShouldRemoveTask() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(task));

        boolean deleted = taskService.delete(1L);

        assertThat(deleted).isTrue();
        verify(taskRepository).delete(task);
    }

    @Test
    void deleteShouldReturnFalseWhenNotFound() {
        when(taskRepository.findById(999L)).thenReturn(Optional.empty());

        assertThat(taskService.delete(999L)).isFalse();
        verify(taskRepository, never()).delete(any(Task.class));
    }

    @Test
    void findTasksShouldDelegateToRepositoryWithSpecificationAndPageable() {
        Page<Task> emptyPage = new PageImpl<>(List.of(), PageRequest.of(0, 20), 0);

        when(taskRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(emptyPage);

        Page<TaskListDTO> result =
                taskService.findTasks("name", "TODO", null, PageRequest.of(0, 20));

        assertThat(result).isEmpty();
        verify(taskRepository).findAll(any(Specification.class), any(Pageable.class));
    }
}
