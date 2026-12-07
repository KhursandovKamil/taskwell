package com.taskwell.common.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EmailUsernameRequest(
    @NotBlank(message = "email is required")
        @Email(message = "email must be a valid email address")
        @Size(max = 255, message = "email must not exceed 255 characters")
        String email,
    @NotBlank(message = "username is required")
        @Size(max = 255, message = "username must not exceed 255 characters")
        String username) {}
