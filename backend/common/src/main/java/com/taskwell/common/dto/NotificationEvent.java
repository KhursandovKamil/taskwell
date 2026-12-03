package com.taskwell.common.dto;

/**
 * Shared Kafka message published on the `notifications` topic by task-service
 * (task.created / task.updated / task.deleted) and consumed by
 * notification-service and websocket-service.
 */
public record NotificationEvent(
        String entityType, Long entityId, String title, String message, String url) {}
