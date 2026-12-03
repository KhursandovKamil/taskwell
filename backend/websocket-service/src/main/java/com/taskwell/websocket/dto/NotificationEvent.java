package com.taskwell.websocket.dto;

public record NotificationEvent(
        String entityType, Long entityId, String title, String message, String url) {}
