package com.taskwell.userservice.service;

import com.taskwell.userservice.entity.User;
import com.taskwell.userservice.repository.UserRepository;
import com.taskwell.userservice.security.AccountContext;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class UserService {

  private final UserRepository userRepository;

  public UserService(UserRepository userRepository) {
    this.userRepository = userRepository;
  }

  public List<User> getUsers() {
    Long accountId = currentAccountId();
    requireOwnerOrAdmin();
    return userRepository.findByParentIdAndIsDeletedFalse(accountId);
  }

  @Transactional
  public User createUser(String email, String firstName, String lastName) {
    Long accountId = currentAccountId();
    requireOwnerOrAdmin();
    if (userRepository.findByEmailAndIsDeletedFalse(email).isPresent()) {
      throw new IllegalArgumentException("Email already in use");
    }
    User user = new User();
    user.setEmail(email);
    user.setFirstName(firstName);
    user.setLastName(lastName);
    user.setParentId(accountId);
    User saved = userRepository.save(user);
    log.info("createUser userId={} email={} accountId={}", saved.getId(), email, accountId);
    return saved;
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
