package com.taskwell.task.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.taskwell.task.entity.ChecklistItem;

public interface ChecklistItemRepository extends JpaRepository<ChecklistItem, Long> {

    List<ChecklistItem> findByTaskId(Long taskId);
}
