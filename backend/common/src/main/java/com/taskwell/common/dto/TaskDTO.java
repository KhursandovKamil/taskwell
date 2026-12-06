package com.taskwell.common.dto;

import java.time.LocalDateTime;
import java.util.List;

public record TaskDTO(
    Long id,
    String name,
    String description,
    String status,
    Long accountId,
    Long assigneeId,
    LocalDateTime createdOn,
    LocalDateTime updatedOn,
    List<ChecklistItemDTO> checklistItems) {}
