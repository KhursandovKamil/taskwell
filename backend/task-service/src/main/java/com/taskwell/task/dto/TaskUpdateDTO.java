package com.taskwell.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record TaskUpdateDTO(
        @NotBlank(message = "name is required")
                @Size(min = 1, max = 100, message = "name must be between 1 and 100 characters")
                String name,
        @Size(max = 1000, message = "description must not exceed 1000 characters")
                String description,
        @NotBlank(message = "status is required") String status,
        @Size(max = 100, message = "checklistItems must not exceed 100 items")
                List<String> checklistItems) {}
