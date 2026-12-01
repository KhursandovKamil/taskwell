package com.taskwell.notification.dto;

/**
 * Kafka message published on the `notifications` topic by task-service
 * (task.created / task.updated / task.deleted) and consumed here.
 */
public record NotificationEvent(
        String entityType,
        Long entityId,
        String title,
        String message,
        String url
) {
}
