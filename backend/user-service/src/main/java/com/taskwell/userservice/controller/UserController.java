package com.taskwell.userservice.controller;

import com.taskwell.common.dto.UserDTO;
import com.taskwell.userservice.entity.Role;
import com.taskwell.userservice.entity.User;
import com.taskwell.userservice.repository.UserRepository;
import com.taskwell.userservice.security.AccountContext;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/users")
public class UserController {

  private final UserRepository userRepository;

  public UserController(UserRepository userRepository) {
    this.userRepository = userRepository;
  }

  @GetMapping
  public ResponseEntity<List<UserDTO>> getUsers() {
    if (!AccountContext.isOwnerOrAdmin()) {
      throw new AccessDeniedException("Only OWNER or ADMIN can list users");
    }

    String accountId = AccountContext.getAccountIdOrNull();
    if (accountId == null) {
      // Account itself (no parent) - return just the account
      String subjectId = AccountContext.getSubjectIdOrNull();
      if (subjectId == null) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
      }
      Optional<User> account = userRepository.findById(Long.valueOf(subjectId));
      return account
          .map(a -> ResponseEntity.ok(List.of(toDTO(a))))
          .orElse(ResponseEntity.notFound().build());
    }

    List<User> users = userRepository.findByParentId(Long.valueOf(accountId));
    return ResponseEntity.ok(users.stream().map(this::toDTO).collect(Collectors.toList()));
  }

  @PostMapping
  @Transactional
  public ResponseEntity<UserDTO> createUser(@RequestBody CreateUserRequest request) {
    if (!AccountContext.isOwnerOrAdmin()) {
      throw new AccessDeniedException("Only OWNER or ADMIN can create users");
    }

    String accountId = AccountContext.getAccountIdOrNull();
    if (accountId == null) {
      throw new AccessDeniedException("Unable to determine account from token");
    }

    if (userRepository.findByEmail(request.email()).isPresent()) {
      return ResponseEntity.status(HttpStatus.CONFLICT).build();
    }

    Role role = Role.USER;
    if (request.role() != null && !request.role().isBlank()) {
      try {
        role = Role.valueOf(request.role());
      } catch (IllegalArgumentException e) {
        return ResponseEntity.badRequest().build();
      }
    }

    User user = new User();
    user.setEmail(request.email());
    user.setFirstName(request.firstName());
    user.setLastName(request.lastName());
    user.setParentId(Long.valueOf(accountId));
    user.setRole(role);
    user.setIsVerified(false);

    userRepository.save(user);

    log.info(
        "createUser userId={} email={} accountId={} role={}",
        user.getId(),
        request.email(),
        accountId,
        role);
    return ResponseEntity.ok(toDTO(user));
  }

  @PatchMapping("/{userId}/role")
  @Transactional
  public ResponseEntity<UserDTO> changeRole(
      @PathVariable Long userId, @RequestBody ChangeRoleRequest request) {
    if (!AccountContext.isOwnerOrAdmin()) {
      throw new AccessDeniedException("Only OWNER or ADMIN can change roles");
    }

    Optional<User> optional = userRepository.findById(userId);
    if (optional.isEmpty()) {
      return ResponseEntity.notFound().build();
    }

    User user = optional.get();

    // Cannot change account's OWNER role
    if (user.getParentId() == null && user.getRole() == Role.OWNER) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    try {
      user.setRole(Role.valueOf(request.role()));
    } catch (IllegalArgumentException e) {
      return ResponseEntity.badRequest().build();
    }

    userRepository.save(user);
    return ResponseEntity.ok(toDTO(user));
  }

  @DeleteMapping("/{userId}")
  @Transactional
  public ResponseEntity<Void> deleteUser(@PathVariable Long userId) {
    if (!AccountContext.isOwnerOrAdmin()) {
      throw new AccessDeniedException("Only OWNER or ADMIN can delete users");
    }

    Optional<User> optional = userRepository.findById(userId);
    if (optional.isEmpty()) {
      return ResponseEntity.notFound().build();
    }

    User user = optional.get();
    user.setIsDeleted(true);
    userRepository.save(user);

    return ResponseEntity.noContent().build();
  }

  @PatchMapping("/{userId}/hide")
  @Transactional
  public ResponseEntity<UserDTO> hideUser(
      @PathVariable Long userId, @RequestBody HideUserRequest request) {
    if (!AccountContext.isOwnerOrAdmin()) {
      throw new AccessDeniedException("Only OWNER or ADMIN can hide users");
    }

    Optional<User> optional = userRepository.findById(userId);
    if (optional.isEmpty()) {
      return ResponseEntity.notFound().build();
    }

    User user = optional.get();
    user.setIsHidden(request.hidden());
    userRepository.save(user);

    return ResponseEntity.ok(toDTO(user));
  }

  @DeleteMapping("/account")
  @Transactional
  public ResponseEntity<Void> deactivateAccount() {
    if (!AccountContext.isOwner()) {
      throw new AccessDeniedException("Only OWNER can deactivate account");
    }

    String subjectId = AccountContext.getSubjectIdOrNull();
    if (subjectId == null) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    Optional<User> optional = userRepository.findById(Long.valueOf(subjectId));
    if (optional.isEmpty()) {
      return ResponseEntity.notFound().build();
    }

    User account = optional.get();
    if (account.getParentId() != null) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    account.setIsDeleted(true);
    // Soft-delete all users in this account
    List<User> users = userRepository.findByParentId(account.getId());
    for (User u : users) {
      u.setIsDeleted(true);
    }
    userRepository.saveAll(users);

    return ResponseEntity.noContent().build();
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
