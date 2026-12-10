package com.taskwell.userservice.service;

import com.taskwell.common.dto.EmailUsernameRequest;
import com.taskwell.common.security.AccountContext;
import com.taskwell.userservice.client.AuthServiceClient;
import com.taskwell.userservice.dto.CreateUserRequest;
import com.taskwell.userservice.dto.UpdateUserRequest;
import com.taskwell.userservice.entity.User;
import com.taskwell.userservice.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.time.LocalDateTime;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class UserService {

  private final UserRepository userRepository;
  private final JdbcTemplate jdbcTemplate;
  private final AuthServiceClient authServiceClient;

  public UserService(
      UserRepository userRepository,
      JdbcTemplate jdbcTemplate,
      AuthServiceClient authServiceClient) {
    this.userRepository = userRepository;
    this.jdbcTemplate = jdbcTemplate;
    this.authServiceClient = authServiceClient;
  }

  public List<User> getUsers() {
    Long accountId = currentAccountId();
    requireOwnerOrAdmin();
    return userRepository.findByParentIdAndIsDeletedFalse(accountId);
  }

  public User getUserById(Long id) {
    requireOwnerOrAdmin();
    return userRepository
        .findByIdAndIsDeletedFalse(id)
        .orElseThrow(() -> new EntityNotFoundException("User not found"));
  }

  public User getAccountMember(Long id) {
    return userRepository
        .findByIdAndParentIdAndIsDeletedFalse(id, currentAccountId())
        .orElseThrow(() -> new EntityNotFoundException("User not found"));
  }

  @Transactional
  public User createUser(CreateUserRequest request) {
    Long accountId = currentAccountId();
    requireOwnerOrAdmin();
    if (userRepository.findByEmailAndIsDeletedFalse(request.email()).isPresent()) {
      throw new IllegalArgumentException("Email already in use");
    }
    if (userRepository.findByUsernameAndIsDeletedFalse(request.username()).isPresent()) {
      throw new IllegalArgumentException("Username already in use");
    }
    Long parentId = request.parentId() != null ? request.parentId() : accountId;
    LocalDateTime now = LocalDateTime.now();
    jdbcTemplate.update(
        """
        INSERT INTO users (id, parent_id, email, username, first_name, last_name, surname, is_deleted, is_hidden, inserted_on, updated_on)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        request.id(),
        parentId,
        request.email(),
        request.username(),
        request.firstName(),
        request.lastName(),
        request.surname(),
        false,
        request.isHidden() != null ? request.isHidden() : false,
        now,
        now);
    User user = new User();
    user.setId(request.id());
    user.setParentId(parentId);
    user.setEmail(request.email());
    user.setUsername(request.username());
    user.setFirstName(request.firstName());
    user.setLastName(request.lastName());
    user.setSurname(request.surname());
    user.setIsDeleted(false);
    user.setIsHidden(request.isHidden() != null ? request.isHidden() : false);
    log.info(
        "createUser userId={} email={} accountId={}", request.id(), request.email(), accountId);
    return user;
  }

  @Transactional
  public User updateUser(Long id, UpdateUserRequest request, String authorizationHeader) {
    requireOwnerOrAdmin();
    User user =
        userRepository
            .findByIdAndIsDeletedFalse(id)
            .orElseThrow(() -> new EntityNotFoundException("User not found"));
    boolean emailChanged = !user.getEmail().equals(request.email());
    boolean usernameChanged = !user.getUsername().equals(request.username());
    if (emailChanged || usernameChanged) {
      authServiceClient.syncUser(
          authorizationHeader, id, new EmailUsernameRequest(request.email(), request.username()));
    }
    user.setFirstName(request.firstName());
    user.setLastName(request.lastName());
    user.setSurname(request.surname());
    user.setUsername(request.username());
    user.setEmail(request.email());
    user.setIsHidden(request.isHidden() != null ? request.isHidden() : user.getIsHidden());
    User saved = userRepository.save(user);
    log.info("updateUser userId={} email={}", saved.getId(), request.email());
    return saved;
  }

  @Transactional
  public void syncUser(Long id, EmailUsernameRequest request) {
    User user =
        userRepository
            .findByIdAndIsDeletedFalse(id)
            .orElseThrow(() -> new EntityNotFoundException("User not found"));
    user.setEmail(request.email());
    user.setUsername(request.username());
    userRepository.save(user);
    log.info("syncUser userId={} email={} username={}", id, request.email(), request.username());
  }

  @Transactional
  public void deleteUser(Long userId) {
    Long accountId = currentAccountId();
    requireOwnerOrAdmin();
    User user =
        userRepository
            .findByIdAndParentIdAndIsDeletedFalse(userId, accountId)
            .orElseThrow(() -> new EntityNotFoundException("User not found"));
    user.setIsDeleted(true);
    userRepository.save(user);
  }

  @Transactional
  public void deactivateAccount() {
    Long accountId = currentAccountId();
    if (!AccountContext.isOwner()) {
      throw new AccessDeniedException("Only OWNER can deactivate account");
    }
    User account =
        userRepository
            .findByIdAndParentIdIsNullAndIsDeletedFalse(accountId)
            .orElseThrow(() -> new EntityNotFoundException("Account not found"));
    account.setIsDeleted(true);
    userRepository.save(account);
    List<User> users = userRepository.findByParentIdAndIsDeletedFalse(accountId);
    for (User u : users) {
      u.setIsDeleted(true);
    }
    userRepository.saveAll(users);
  }

  private Long currentAccountId() {
    String accountId = AccountContext.getAccountIdOrNull();
    if (accountId == null) {
      throw new AccessDeniedException("Account context is missing");
    }
    try {
      return Long.parseLong(accountId);
    } catch (NumberFormatException e) {
      throw new AccessDeniedException("Invalid account id: " + accountId);
    }
  }

  private void requireOwnerOrAdmin() {
    if (!AccountContext.isOwnerOrAdmin()) {
      throw new AccessDeniedException("Only OWNER or ADMIN can perform this action");
    }
  }
}
