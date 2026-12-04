package com.taskwell.common.dto;

import java.time.LocalDateTime;

public record NotificationDTO(
        Long id,
        String entityType,
        Long entityId,
        String eventName,
        boolean isRead,
        LocalDateTime insertedOn,
        LocalDateTime updatedOn) {}
