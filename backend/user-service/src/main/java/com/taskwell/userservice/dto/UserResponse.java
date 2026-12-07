package com.taskwell.userservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UserResponse(
    @NotNull(message = "id is required") Long id,
    @NotBlank(message = "email is required")
        @Email(message = "email must be a valid email address")
        @Size(max = 255, message = "email must not exceed 255 characters")
        String email,
    @NotBlank(message = "username is required")
        @Size(max = 255, message = "username must not exceed 255 characters")
        String username,
    @NotBlank(message = "firstName is required")
        @Size(max = 100, message = "firstName must not exceed 100 characters")
        String firstName,
    @NotBlank(message = "lastName is required")
        @Size(max = 100, message = "lastName must not exceed 100 characters")
        String lastName,
    @Size(max = 100, message = "surname must not exceed 100 characters") String surname,
    @NotNull(message = "isHidden is required") Boolean isHidden,
    @NotNull(message = "isDeleted is required") Boolean isDeleted,
    Long parentId) {}
