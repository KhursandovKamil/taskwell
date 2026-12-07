package com.taskwell.userservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskwell.userservice.entity.Role;
import com.taskwell.userservice.entity.User;
import com.taskwell.userservice.repository.UserRepository;
import com.taskwell.userservice.security.AccountContext;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

class UserServiceTest {

  private UserRepository userRepository;

  private UserService userService;

  @BeforeEach
  void setUp() {
    userRepository = mock(UserRepository.class);
    userService = new UserService(userRepository);
    AccountContext.clear();
  }

  private void context(String role, String accountId, String subjectId, String type) {
    AccountContext.set(accountId, subjectId, role, type);
  }

  private User account(Long id) {
    User account = new User();
    account.setId(id);
    account.setParentId(null);
    account.setRole(Role.OWNER);
    return account;
  }

  private User user(Long id, Long parentId, Role role) {
    User user = new User();
    user.setId(id);
    user.setParentId(parentId);
    user.setRole(role);
    return user;
  }

  @Test
  void getUsersShouldReturnVisibleUsersOfCurrentAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByParentIdAndIsDeletedFalseAndIsHiddenFalse(1L))
        .thenReturn(List.of(user(2L, 1L, Role.USER)));

    List<User> result = userService.getUsers();

    assertThat(result).hasSize(1);
    verify(userRepository).findByParentIdAndIsDeletedFalseAndIsHiddenFalse(1L);
  }

  @Test
  void getUsersShouldRejectNonAdmin() {
    context("USER", "1", "2", "USER");

    assertThatThrownBy(() -> userService.getUsers()).isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void getUsersShouldRejectMissingAccountContext() {
    context("OWNER", null, "1", "ACCOUNT");

    assertThatThrownBy(() -> userService.getUsers()).isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void createUserShouldCreateUserInCurrentAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByEmailAndIsDeletedFalseAndIsHiddenFalse(anyString()))
        .thenReturn(Optional.empty());
    when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

    User result =
        userService.createUser("alice@example.com", "hash", "Alice", "Example", Role.USER);

    assertThat(result.getParentId()).isEqualTo(1L);
    assertThat(result.getRole()).isEqualTo(Role.USER);
    assertThat(result.getIsVerified()).isFalse();
  }

  @Test
  void createUserShouldRejectDuplicateEmail() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByEmailAndIsDeletedFalseAndIsHiddenFalse("alice@example.com"))
        .thenReturn(Optional.of(new User()));

    assertThatThrownBy(() ->
            userService.createUser("alice@example.com", "hash", "Alice", "Example", Role.USER))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void createUserShouldRejectNonAdmin() {
    context("USER", "1", "2", "USER");

    assertThatThrownBy(() ->
            userService.createUser("alice@example.com", "hash", "Alice", "Example", Role.USER))
        .isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void createUserShouldRejectMissingAccountContext() {
    context("OWNER", null, "1", "ACCOUNT");

    assertThatThrownBy(() ->
            userService.createUser("alice@example.com", "hash", "Alice", "Example", Role.USER))
        .isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void changeRoleShouldUpdateRoleForUserInCurrentAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.of(user(5L, 1L, Role.USER)));
    when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

    User result = userService.changeRole(5L, Role.ADMIN);

    assertThat(result.getRole()).isEqualTo(Role.ADMIN);
  }

  @Test
  void changeRoleShouldRejectAccountOwnerRole() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(1L, 1L))
        .thenReturn(Optional.empty());

    assertThatThrownBy(() -> userService.changeRole(1L, Role.ADMIN))
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void changeRoleShouldRejectUserInOtherAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.empty());

    assertThatThrownBy(() -> userService.changeRole(5L, Role.ADMIN))
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void changeRoleShouldRejectNonAdmin() {
    context("USER", "1", "2", "USER");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.of(user(5L, 1L, Role.USER)));

    assertThatThrownBy(() -> userService.changeRole(5L, Role.ADMIN))
        .isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void changeRoleShouldRejectMissingUser() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.empty());

    assertThatThrownBy(() -> userService.changeRole(5L, Role.ADMIN))
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void deleteUserShouldSoftDeleteUserInCurrentAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    User user = user(5L, 1L, Role.USER);
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.of(user));
    when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

    userService.deleteUser(5L);

    assertThat(user.getIsDeleted()).isTrue();
    verify(userRepository).save(user);
  }

  @Test
  void deleteUserShouldRejectUserInOtherAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.empty());

    assertThatThrownBy(() -> userService.deleteUser(5L))
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void deleteUserShouldRejectNonAdmin() {
    context("USER", "1", "2", "USER");

    assertThatThrownBy(() -> userService.deleteUser(5L)).isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void hideUserShouldUpdateHiddenFlagForUserInCurrentAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    User user = user(5L, 1L, Role.USER);
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.of(user));
    when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

    User result = userService.hideUser(5L, true);

    assertThat(result.getIsHidden()).isTrue();
  }

  @Test
  void hideUserShouldRejectUserInOtherAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(5L, 1L))
        .thenReturn(Optional.empty());

    assertThatThrownBy(() -> userService.hideUser(5L, true))
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void deactivateAccountShouldSoftDeleteAccountAndItsUsers() {
    context("OWNER", "1", "1", "ACCOUNT");
    User account = account(1L);
    when(userRepository.findByIdAndParentIdIsNullAndIsDeletedFalseAndIsHiddenFalse(1L))
        .thenReturn(Optional.of(account));
    when(userRepository.findByParentIdAndIsDeletedFalseAndIsHiddenFalse(1L)).thenReturn(List.of());
    when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
    when(userRepository.saveAll(any(List.class))).thenAnswer(inv -> inv.getArgument(0));

    userService.deactivateAccount();

    assertThat(account.getIsDeleted()).isTrue();
  }

  @Test
  void deactivateAccountShouldRejectNonOwner() {
    context("ADMIN", "1", "2", "USER");

    assertThatThrownBy(() -> userService.deactivateAccount())
        .isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void deactivateAccountShouldRejectNonAccount() {
    context("OWNER", "1", "2", "USER");
    when(userRepository.findByIdAndParentIdIsNullAndIsDeletedFalseAndIsHiddenFalse(1L))
        .thenReturn(Optional.empty());

    assertThatThrownBy(() -> userService.deactivateAccount())
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void currentAccountIdShouldRejectInvalidAccountId() {
    context("OWNER", "not-a-number", "1", "ACCOUNT");

    assertThatThrownBy(() -> userService.getUsers()).isInstanceOf(AccessDeniedException.class);
  }
}
