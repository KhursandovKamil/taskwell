package com.taskwell.task.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record TaskExportRequestDTO(
    @NotNull TaskExportMode mode, String name, String status, LocalDate insertedOn) {}
