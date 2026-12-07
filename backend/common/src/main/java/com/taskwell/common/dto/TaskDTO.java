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
    LocalDateTime insertedOn,
    LocalDateTime updatedOn,
    List<ChecklistItemDTO> checklistItems) {}
