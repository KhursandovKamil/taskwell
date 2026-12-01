package com.taskwell.task.kafka;

/**
 * Kafka event published on the `notifications` topic by task-service on task CUD.
 * Consumed by notification-service NotificationKafkaConsumer.
 */
public record TaskNotificationEvent(
        String entityType,
        Long entityId,
        String title,
        String message,
        String url
) {
}
