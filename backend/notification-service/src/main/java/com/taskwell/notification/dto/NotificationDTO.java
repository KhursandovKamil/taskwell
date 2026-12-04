package com.taskwell.notification.dto;

import java.time.LocalDateTime;

public record NotificationDTO(
        Long id,
        String entityType,
        Long entityId,
        boolean isRead,
        LocalDateTime insertedOn,
        LocalDateTime updatedOn,
        String title,
        String message,
        String url) {}
