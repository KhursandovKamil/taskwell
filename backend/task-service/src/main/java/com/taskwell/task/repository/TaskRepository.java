package com.taskwell.task.repository;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.taskwell.task.entity.Task;

/**
 * Repository for tasks. Exposes specification-based querying used for the
 * filterable, paginated, sortable task list endpoint.
 */
public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {
}
