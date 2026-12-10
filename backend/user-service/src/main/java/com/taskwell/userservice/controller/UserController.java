package com.taskwell.userservice.controller;

import com.taskwell.common.dto.EmailUsernameRequest;
import com.taskwell.userservice.dto.AccountMemberResponse;
import com.taskwell.userservice.dto.CreateUserRequest;
import com.taskwell.userservice.dto.UpdateUserRequest;
import com.taskwell.userservice.dto.UserResponse;
import com.taskwell.userservice.mapper.UserMapper;
import com.taskwell.userservice.service.UserService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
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
  private final UserMapper userMapper;

  public UserController(UserService userService, UserMapper userMapper) {
    this.userService = userService;
    this.userMapper = userMapper;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<List<UserResponse>> getUsers() {
    List<com.taskwell.userservice.entity.User> users = userService.getUsers();
    return ResponseEntity.ok(users.stream().map(userMapper::toDTO).collect(Collectors.toList()));
  }

  @GetMapping("/{id}")
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<UserResponse> getUser(@PathVariable Long id) {
    com.taskwell.userservice.entity.User user = userService.getUserById(id);
    return ResponseEntity.ok(userMapper.toDTO(user));
  }

  @GetMapping("/{id}/membership")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<AccountMemberResponse> getAccountMember(@PathVariable Long id) {
    com.taskwell.userservice.entity.User user = userService.getAccountMember(id);

    return ResponseEntity.ok(userMapper.toAccountMemberDTO(user));
  }

  @PostMapping
  @Transactional
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<UserResponse> createUser(@RequestBody CreateUserRequest request) {
    com.taskwell.userservice.entity.User user = userService.createUser(request);
    return ResponseEntity.status(HttpStatus.CREATED).body(userMapper.toDTO(user));
  }

  @PutMapping("/{id}")
  @Transactional
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<UserResponse> updateUser(
      @PathVariable Long id,
      @RequestBody UpdateUserRequest request,
      HttpServletRequest httpRequest) {
    String authorizationHeader = httpRequest.getHeader("Authorization");
    com.taskwell.userservice.entity.User user =
        userService.updateUser(id, request, authorizationHeader);
    return ResponseEntity.ok(userMapper.toDTO(user));
  }

  @PutMapping("/{id}/sync")
  @Transactional
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<Void> syncUser(
      @PathVariable Long id, @RequestBody EmailUsernameRequest request) {
    userService.syncUser(id, request);
    return ResponseEntity.noContent().build();
  }

  @DeleteMapping("/{id}")
  @Transactional
  @PreAuthorize("hasAnyRole('OWNER','ADMIN')")
  public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
    userService.deleteUser(id);
    return ResponseEntity.noContent().build();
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
}
