package com.taskwell.task.service;

import com.taskwell.common.dto.TaskDTO;
import com.taskwell.common.dto.TaskListDTO;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.repository.TaskRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Task business service.
 */
@Service
public class TaskService {

    private static final Logger log = LoggerFactory.getLogger(TaskService.class);

    private static final String DEFAULT_STATUS = "TODO";

    private final TaskRepository taskRepository;
    private final TaskEntityMapper mapper;

    public TaskService(TaskRepository taskRepository, TaskEntityMapper mapper) {
        this.taskRepository = taskRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public Page<TaskListDTO> findTasks(
            String name, String status, LocalDate createdOn, Pageable pageable) {
        Pageable sortPageable = pageable;
        if (sortPageable.getSort().isUnsorted()) {
            sortPageable =
                    org.springframework.data.domain.PageRequest.of(
                            sortPageable.getPageNumber(),
                            sortPageable.getPageSize(),
                            org.springframework.data.domain.Sort.by("name").ascending());
        }

        Specification<Task> spec = (root, query, criteriaBuilder) -> criteriaBuilder.conjunction();
        if (name != null && !name.isBlank()) {
            String pattern = "%" + name.toLowerCase() + "%";
            spec =
                    spec.and(
                            (root, query, criteriaBuilder) ->
                                    criteriaBuilder.like(
                                            criteriaBuilder.lower(root.get("name")), pattern));
        }
        if (status != null && !status.isBlank()) {
            spec =
                    spec.and(
                            (root, query, criteriaBuilder) ->
                                    criteriaBuilder.equal(root.get("status"), status));
        }
        if (createdOn != null) {
            LocalDateTime start = createdOn.atStartOfDay();
            LocalDateTime end = start.plusDays(1);
            spec =
                    spec.and(
                            (root, query, criteriaBuilder) ->
                                    criteriaBuilder.between(root.get("createdOn"), start, end));
        }

        return taskRepository.findAll(spec, sortPageable).map(mapper::toListDTO);
    }

    @Transactional
    public TaskDTO createTask(TaskCreateDTO createDTO) {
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
        return taskRepository.findById(id).map(mapper::toDTO);
    }

    @Transactional
    public Optional<TaskDTO> update(Long id, TaskUpdateDTO updateDTO) {
        return taskRepository
                .findById(id)
                .map(
                        task -> {
                            mapper.updateEntity(updateDTO, task);
                            replaceChecklistItems(task, updateDTO.checklistItems());
                            Task saved = taskRepository.save(task);
                            return mapper.toDTO(saved);
                        });
    }

    /**
     * Replaces the task's checklist items when the update payload carries them.
     * A {@code null} list leaves existing items untouched; an empty list clears them.
     * New items are created uncompleted, matching create-task semantics.
     * The managed collection is mutated in place (same instance) so Hibernate's
     * dirty checking removes deleted items (orphanRemoval = true) and inserts new ones;
     * replacing the collection instance would break orphan deletion.
     */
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
                .findById(id)
                .map(
                        task -> {
                            taskRepository.delete(task);
                            return true;
                        })
                .orElse(false);
    }
}
