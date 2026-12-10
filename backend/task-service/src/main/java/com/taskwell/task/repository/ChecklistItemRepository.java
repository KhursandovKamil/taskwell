package com.taskwell.task.repository;

import com.taskwell.task.dto.ChecklistItemTitleDTO;
import com.taskwell.task.entity.ChecklistItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ChecklistItemRepository extends JpaRepository<ChecklistItem, Long> {

  List<ChecklistItem> findByTaskId(Long taskId);

  @Query(
      "select new com.taskwell.task.dto.ChecklistItemTitleDTO(item.task.id, item.title) "
          + "from ChecklistItem item where item.task.id in :taskIds order by item.id")
  List<ChecklistItemTitleDTO> findTitlesByTaskIds(List<Long> taskIds);
}
