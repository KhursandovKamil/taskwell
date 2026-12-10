package com.taskwell.task.dto;

import jakarta.validation.constraints.NotNull;

public record TaskExportRequestDTO(@NotNull TaskExportMode mode) {}
