package com.taskwell.common.dto;

import java.time.LocalDateTime;

public record ChecklistItemDTO(
        Long id,
        String title,
        boolean completed,
        LocalDateTime createdOn,
        LocalDateTime updatedOn) {}
