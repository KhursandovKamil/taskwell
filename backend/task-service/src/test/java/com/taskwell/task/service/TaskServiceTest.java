package com.taskwell.task.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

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
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

import com.taskwell.common.dto.TaskDTO;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;
import com.taskwell.task.entity.Task;
import com.taskwell.task.repository.ChecklistItemRepository;
import com.taskwell.task.repository.TaskRepository;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private ChecklistItemRepository checklistItemRepository;

    @InjectMocks
    private TaskServiceImpl taskService;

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
        TaskCreateDTO createDTO = new TaskCreateDTO();
        createDTO.setName("New task");
        createDTO.setDescription("desc");
        createDTO.setChecklistItems(List.of("a", "b"));

        when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> {
            Task saved = invocation.getArgument(0);
            saved.setId(42L);
            return saved;
        });

        TaskDTO result = taskService.createTask(createDTO);

        assertThat(result.getName()).isEqualTo("New task");
        assertThat(result.getStatus()).isEqualTo("TODO");
        assertThat(result.getChecklistItems()).hasSize(2);
        assertThat(result.getChecklistItems().get(0).getTitle()).isEqualTo("a");
        assertThat(result.getChecklistItems().get(0).isCompleted()).isFalse();

        verify(taskRepository).save(any(Task.class));
    }

    @Test
    void findByIdShouldReturnDtoWhenFound() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(task));

        Optional<TaskDTO> result = taskService.findById(1L);

        assertThat(result).isPresent();
        assertThat(result.get().getName()).isEqualTo("Task");
    }

    @Test
    void findByIdShouldReturnEmptyWhenNotFound() {
        when(taskRepository.findById(999L)).thenReturn(Optional.empty());

        assertThat(taskService.findById(999L)).isEmpty();
    }

    @Test
    void updateShouldModifyTaskFields() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(task));
        when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TaskUpdateDTO updateDTO = new TaskUpdateDTO();
        updateDTO.setName("Renamed");
        updateDTO.setDescription("new desc");
        updateDTO.setStatus("DONE");

        Optional<TaskDTO> result = taskService.update(1L, updateDTO);

        assertThat(result).isPresent();
        assertThat(result.get().getName()).isEqualTo("Renamed");
        assertThat(result.get().getStatus()).isEqualTo("DONE");
        verify(taskRepository).save(any(Task.class));
    }

    @Test
    void updateShouldReturnEmptyWhenNotFound() {
        when(taskRepository.findById(999L)).thenReturn(Optional.empty());

        TaskUpdateDTO updateDTO = new TaskUpdateDTO();
        updateDTO.setName("Renamed");
        updateDTO.setDescription("d");
        updateDTO.setStatus("TODO");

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

        Page<TaskDTO> result = taskService.findTasks("name", "TODO", null, PageRequest.of(0, 20));

        assertThat(result).isEmpty();
        verify(taskRepository).findAll(any(Specification.class), any(Pageable.class));
    }
}
