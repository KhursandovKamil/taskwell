package com.taskwell.task.repository;

import com.taskwell.task.entity.Task;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {

  List<Task> findByAccountIdAndIsDeletedFalse(Long accountId);

  @EntityGraph(attributePaths = "checklistItems")
  List<Task> findByAccountIdAndIsDeletedFalseOrderByUpdatedOnDescIdAsc(Long accountId);

  Optional<Task> findByIdAndIsDeletedFalse(Long id);

  Optional<Task> findByIdAndAccountIdAndIsDeletedFalse(Long id, Long accountId);
}
