package com.taskwell.userservice.repository;

import com.taskwell.userservice.entity.Task;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {

  List<Task> findByAccountId(Long accountId);

  Optional<Task> findByIdAndAccountId(Long id, Long accountId);
}
