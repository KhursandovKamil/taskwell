package com.taskwell.notification.dto;

import java.util.List;

/**
 * Payload for bulk notification operations (read / unread / delete).
 */
public record BulkNotificationRequest(List<Long> ids) {
}
