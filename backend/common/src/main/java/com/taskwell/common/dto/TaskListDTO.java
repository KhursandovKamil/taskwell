package com.taskwell.common.dto;

import java.time.LocalDateTime;

public record TaskListDTO(
        Long id,
        String name,
        String description,
        String status,
        LocalDateTime createdOn,
        LocalDateTime updatedOn) {}
