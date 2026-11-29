package com.taskwell.task.service;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.taskwell.common.dto.TaskDTO;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;

/**
 * Task business logic. Kept free of infrastructure and logging concerns;
 * audit logging is handled by the ticket 03 AOP aspect.
 */
public interface TaskService {

    Page<TaskDTO> findTasks(String name, String status, LocalDate createdOn, Pageable pageable);

    TaskDTO createTask(TaskCreateDTO createDTO);

    Optional<TaskDTO> findById(Long id);

    Optional<TaskDTO> update(Long id, TaskUpdateDTO updateDTO);

    boolean delete(Long id);
}
