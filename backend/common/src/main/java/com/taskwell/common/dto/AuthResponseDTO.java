package com.taskwell.common.dto;

import jakarta.validation.constraints.NotBlank;

public record AuthResponseDTO(@NotBlank(message = "accessToken is required") String accessToken) {}
