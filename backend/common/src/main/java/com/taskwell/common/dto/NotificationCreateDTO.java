package com.taskwell.common.dto;

public record NotificationCreateDTO(
    String entityType, Long entityId, String eventName, Long accountId) {}
