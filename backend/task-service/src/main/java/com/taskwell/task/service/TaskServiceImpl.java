package com.taskwell.task.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.taskwell.common.dto.ChecklistItemDTO;
import com.taskwell.common.dto.TaskDTO;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;
import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import com.taskwell.task.repository.ChecklistItemRepository;
import com.taskwell.task.repository.TaskRepository;

/**
 * Implementation of {@link TaskService}.
 */
@Service
@Transactional
public class TaskServiceImpl implements TaskService {

    private static final String DEFAULT_STATUS = "TODO";

    private final TaskRepository taskRepository;
    private final ChecklistItemRepository checklistItemRepository;

    public TaskServiceImpl(TaskRepository taskRepository,
                           ChecklistItemRepository checklistItemRepository) {
        this.taskRepository = taskRepository;
        this.checklistItemRepository = checklistItemRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TaskDTO> findTasks(String name, String status, LocalDate createdOn, Pageable pageable) {
        Pageable sortPageable = pageable;
        if (sortPageable.getSort().isUnsorted()) {
            sortPageable = org.springframework.data.domain.PageRequest.of(
                    sortPageable.getPageNumber(),
                    sortPageable.getPageSize(),
                    org.springframework.data.domain.Sort.by("name").ascending());
        }

        Specification<Task> spec = (root, query, criteriaBuilder) -> criteriaBuilder.conjunction();
        if (name != null && !name.isBlank()) {
            String pattern = "%" + name.toLowerCase() + "%";
            spec = spec.and((root, query, criteriaBuilder) ->
                    criteriaBuilder.like(criteriaBuilder.lower(root.get("name")), pattern));
        }
        if (status != null && !status.isBlank()) {
            spec = spec.and((root, query, criteriaBuilder) ->
                    criteriaBuilder.equal(root.get("status"), status));
        }
        if (createdOn != null) {
            LocalDateTime start = createdOn.atStartOfDay();
            LocalDateTime end = start.plusDays(1);
            spec = spec.and((root, query, criteriaBuilder) ->
                    criteriaBuilder.between(root.get("createdOn"), start, end));
        }

        return taskRepository.findAll(spec, sortPageable).map(this::toDto);
    }

    @Override
    public TaskDTO createTask(TaskCreateDTO createDTO) {
        Task task = new Task();
        task.setName(createDTO.getName());
        task.setDescription(createDTO.getDescription());
        task.setStatus(DEFAULT_STATUS);

        List<ChecklistItem> items = new ArrayList<>();
        if (createDTO.getChecklistItems() != null) {
            for (String title : createDTO.getChecklistItems()) {
                ChecklistItem item = new ChecklistItem();
                item.setTitle(title);
                item.setCompleted(false);
                item.setTask(task);
                items.add(item);
            }
        }
        task.setChecklistItems(items);

        Task saved = taskRepository.save(task);
        return toDto(saved);
    }

    @Override
    public Optional<TaskDTO> findById(Long id) {
        return taskRepository.findById(id).map(this::toDto);
    }

    @Override
    public Optional<TaskDTO> update(Long id, TaskUpdateDTO updateDTO) {
        return taskRepository.findById(id).map(task -> {
            task.setName(updateDTO.getName());
            task.setDescription(updateDTO.getDescription());
            task.setStatus(updateDTO.getStatus());
            Task saved = taskRepository.save(task);
            return toDto(saved);
        });
    }

    @Override
    public boolean delete(Long id) {
        return taskRepository.findById(id).map(task -> {
            taskRepository.delete(task);
            return true;
        }).orElse(false);
    }

    private TaskDTO toDto(Task task) {
        TaskDTO dto = new TaskDTO();
        dto.setId(task.getId());
        dto.setName(task.getName());
        dto.setDescription(task.getDescription());
        dto.setStatus(task.getStatus());
        dto.setCreatedOn(task.getCreatedOn());
        dto.setUpdatedOn(task.getUpdatedOn());

        List<ChecklistItemDTO> itemDtos = new ArrayList<>();
        for (ChecklistItem item : task.getChecklistItems()) {
            ChecklistItemDTO itemDto = new ChecklistItemDTO();
            itemDto.setId(item.getId());
            itemDto.setTitle(item.getTitle());
            itemDto.setCompleted(item.isCompleted());
            itemDto.setCreatedOn(item.getCreatedOn());
            itemDto.setUpdatedOn(item.getUpdatedOn());
            itemDtos.add(itemDto);
        }
        dto.setChecklistItems(itemDtos);
        return dto;
    }
}
