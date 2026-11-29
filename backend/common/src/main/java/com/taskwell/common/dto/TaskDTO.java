package com.taskwell.common.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Shared task representation. Lives in the common module so other services
 * can reference it.
 */
public record TaskDTO(
        Long id,
        String name,
        String description,
        String status,
        LocalDateTime createdOn,
        LocalDateTime updatedOn,
        List<ChecklistItemDTO> checklistItems
) {
}
