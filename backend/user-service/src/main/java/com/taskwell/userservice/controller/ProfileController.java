package com.taskwell.userservice.controller;

import com.taskwell.userservice.dto.ProfileRequest;
import com.taskwell.userservice.dto.ProfileResponse;
import com.taskwell.userservice.service.ProfileService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/users")
public class ProfileController {

  private final ProfileService profileService;

  public ProfileController(ProfileService profileService) {
    this.profileService = profileService;
  }

  @GetMapping("/{id}/profile")
  @PreAuthorize("hasAnyRole('OWNER','ADMIN') or #id.toString() == principal.claims['sub']")
  public ResponseEntity<ProfileResponse> getProfile(@PathVariable Long id) {
    return profileService
        .getProfile(id)
        .map(ResponseEntity::ok)
        .orElseGet(ResponseEntity.notFound()::build);
  }

  @PostMapping("/{id}/profile")
  @PreAuthorize("hasAnyRole('OWNER','ADMIN') or #id.toString() == principal.claims['sub']")
  public ResponseEntity<ProfileResponse> createProfile(
      @PathVariable Long id, @Valid @RequestBody ProfileRequest request) {
    return saveProfile(id, request);
  }

  @PutMapping("/{id}/profile")
  @PreAuthorize("hasAnyRole('OWNER','ADMIN') or #id.toString() == principal.claims['sub']")
  public ResponseEntity<ProfileResponse> updateProfile(
      @PathVariable Long id, @Valid @RequestBody ProfileRequest request) {
    return saveProfile(id, request);
  }

  private ResponseEntity<ProfileResponse> saveProfile(Long id, ProfileRequest request) {
    ProfileResponse saved = profileService.saveProfile(id, request);
    log.info("saveProfile userId={}", id);
    return ResponseEntity.ok(saved);
  }

  @ExceptionHandler(EntityNotFoundException.class)
  public ResponseEntity<Void> handleNotFound(EntityNotFoundException ex) {
    return ResponseEntity.notFound().build();
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<Void> handleAccessDenied(AccessDeniedException ex) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
  }
}
