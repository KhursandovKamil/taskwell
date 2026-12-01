package com.taskwell.task.kafka;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Kafka event published on the `notifications` topic by task-service on task CUD.
 * Consumed by notification-service NotificationKafkaConsumer.
 * Mirrors the producer payload so the consumer can deserialize it without the
 * task-service classes on its classpath.
 */
public record TaskNotificationEvent(
        @JsonProperty("entityType") String entityType,
        @JsonProperty("entityId") Long entityId,
        @JsonProperty("title") String title,
        @JsonProperty("message") String message,
        @JsonProperty("url") String url
) {

    @JsonCreator
    public TaskNotificationEvent {
    }
}
