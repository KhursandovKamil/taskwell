package com.taskwell.common.dto;

import java.time.LocalDateTime;

/**
 * Lightweight task representation for the task list endpoint.
 *
 * Intentionally excludes {@code description} and {@code checklistItems}:
 * the list view shows only name, status and created/updated dates, so the
 * list endpoint must not select (let alone transfer) checklist items — that
 * would be an N+1 problem. Checklist items are fetched exclusively through
 * {@code GET /api/tasks/{id}} when the task details are opened.
 */
public record TaskListDTO(
        Long id,
        String name,
        String description,
        String status,
        LocalDateTime createdOn,
        LocalDateTime updatedOn
) {
}
