package com.taskwell.userservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileRequest(
    @NotBlank(message = "phone is required")
        @Size(max = 100, message = "phone must not exceed 100 characters")
        String phone,
    @Size(max = 500, message = "address must not exceed 500 characters") String address,
    @Size(max = 10, message = "countryCode must not exceed 10 characters") String countryCode,
    @Size(max = 100, message = "city must not exceed 100 characters") String city,
    @Size(max = 500, message = "linkedinUrl must not exceed 500 characters") String linkedinUrl,
    @Size(max = 500, message = "facebookUrl must not exceed 500 characters") String facebookUrl,
    @Size(max = 500, message = "website must not exceed 500 characters") String website,
    String bio) {}
