package com.taskwell.userservice.dto;

public record ProfileResponse(
    Long id,
    String phone,
    String address,
    String countryCode,
    String city,
    String linkedinUrl,
    String facebookUrl,
    String website,
    String bio) {}
