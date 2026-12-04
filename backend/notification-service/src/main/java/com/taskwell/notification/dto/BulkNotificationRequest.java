package com.taskwell.notification.dto;

import java.util.List;

public record BulkNotificationRequest(List<Long> ids) {}
