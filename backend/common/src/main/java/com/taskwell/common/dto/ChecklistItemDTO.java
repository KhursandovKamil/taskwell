package com.taskwell.common.dto;

import java.time.LocalDateTime;

/**
 * Checklist item representation nested inside TaskDTO.
 */
public record ChecklistItemDTO(
        Long id,
        String title,
        boolean completed,
        LocalDateTime createdOn,
        LocalDateTime updatedOn
) {
}
