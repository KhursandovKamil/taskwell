package com.taskwell.common.dto;

public record NotificationEvent(
        String entityType, Long entityId, String title, String message, String url) {}
