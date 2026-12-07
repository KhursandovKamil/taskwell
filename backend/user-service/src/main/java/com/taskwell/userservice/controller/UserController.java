package com.taskwell.userservice.controller;

import com.taskwell.common.dto.UserDTO;
import com.taskwell.userservice.entity.Role;
import com.taskwell.userservice.entity.User;
import com.taskwell.userservice.service.UserService;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/users")
public class UserController {

  private final UserService userService;

  public UserController(UserService userService) {
    this.userService = userService;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<List<UserDTO>> getUsers() {
    List<User> users = userService.getUsers();
    return ResponseEntity.ok(users.stream().map(this::toDTO).collect(Collectors.toList()));
  }

  @PostMapping
  @Transactional
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<UserDTO> createUser(@RequestBody CreateUserRequest request) {
    Role role = Role.USER;
    if (request.role() != null && !request.role().isBlank()) {
      try {
        role = Role.valueOf(request.role());
      } catch (IllegalArgumentException e) {
        return ResponseEntity.badRequest().build();
      }
    }
    User user =
        userService.createUser(
            request.email(), request.password(), request.firstName(), request.lastName(), role);
    return ResponseEntity.ok(toDTO(user));
  }

  @PatchMapping("/{userId}/role")
  @Transactional
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<UserDTO> changeRole(
      @PathVariable Long userId, @RequestBody ChangeRoleRequest request) {
    Role role;
    try {
      role = Role.valueOf(request.role());
    } catch (IllegalArgumentException e) {
      return ResponseEntity.badRequest().build();
    }
    User user = userService.changeRole(userId, role);
    return ResponseEntity.ok(toDTO(user));
  }

  @DeleteMapping("/{userId}")
  @Transactional
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<Void> deleteUser(@PathVariable Long userId) {
    userService.deleteUser(userId);
    return ResponseEntity.noContent().build();
  }

  @PatchMapping("/{userId}/hide")
  @Transactional
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<UserDTO> hideUser(
      @PathVariable Long userId, @RequestBody HideUserRequest request) {
    User user = userService.hideUser(userId, request.hidden());
    return ResponseEntity.ok(toDTO(user));
  }

  @DeleteMapping("/account")
  @Transactional
  @PreAuthorize("hasRole('OWNER')")
  public ResponseEntity<Void> deactivateAccount() {
    userService.deactivateAccount();
    return ResponseEntity.noContent().build();
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<Void> handleAccessDenied(AccessDeniedException ex) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
  }

  @ExceptionHandler(EntityNotFoundException.class)
  public ResponseEntity<Void> handleNotFound(EntityNotFoundException ex) {
    return ResponseEntity.notFound().build();
  }

  @ExceptionHandler(IllegalArgumentException.class)
  public ResponseEntity<Void> handleIllegalArgument(IllegalArgumentException ex) {
    return ResponseEntity.badRequest().build();
  }

  private UserDTO toDTO(User user) {
    return new UserDTO(
        user.getId(),
        user.getEmail(),
        user.getFirstName(),
        user.getLastName(),
        user.getRole().name(),
        user.getIsVerified(),
        user.getIsHidden(),
        user.getIsDeleted());
  }

  public record CreateUserRequest(
      String email, String password, String firstName, String lastName, String role) {}

  public record ChangeRoleRequest(String role) {}

  public record HideUserRequest(boolean hidden) {}
}
