package com.taskwell.userservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskwell.userservice.dto.CreateUserRequest;
import com.taskwell.userservice.dto.UpdateUserRequest;
import com.taskwell.userservice.entity.User;
import com.taskwell.userservice.repository.UserRepository;
import com.taskwell.userservice.security.AccountContext;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;

class UserServiceTest {

  private UserRepository userRepository;
  private JdbcTemplate jdbcTemplate;
  private UserService userService;

  @BeforeEach
  void setUp() {
    userRepository = mock(UserRepository.class);
    jdbcTemplate = mock(JdbcTemplate.class);
    userService = new UserService(userRepository, jdbcTemplate);
    AccountContext.clear();
  }

  private void context(String role, String accountId, String subjectId, String type) {
    AccountContext.set(accountId, subjectId, role, type);
  }

  private User account(Long id) {
    User account = new User();
    account.setId(id);
    account.setParentId(null);
    return account;
  }

  private User user(Long id, Long parentId) {
    User user = new User();
    user.setId(id);
    user.setParentId(parentId);
    return user;
  }

  @Test
  void getUsersShouldReturnVisibleUsersOfCurrentAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByParentIdAndIsDeletedFalse(1L)).thenReturn(List.of(user(2L, 1L)));

    List<User> result = userService.getUsers();

    assertThat(result).hasSize(1);
    verify(userRepository).findByParentIdAndIsDeletedFalse(1L);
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
    when(userRepository.findByEmailAndIsDeletedFalse(anyString())).thenReturn(Optional.empty());
    when(userRepository.findByUsernameAndIsDeletedFalse(anyString())).thenReturn(Optional.empty());
    when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

    CreateUserRequest request =
        new CreateUserRequest(10L, "alice@example.com", "alice", "Alice", "Example", null, false);
    User result = userService.createUser(request);

    assertThat(result.getId()).isEqualTo(10L);
    assertThat(result.getParentId()).isEqualTo(1L);
    assertThat(result.getEmail()).isEqualTo("alice@example.com");
    assertThat(result.getFirstName()).isEqualTo("Alice");
    assertThat(result.getLastName()).isEqualTo("Example");
  }

  @Test
  void createUserShouldRejectDuplicateEmail() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByEmailAndIsDeletedFalse("alice@example.com"))
        .thenReturn(Optional.of(new User()));
    CreateUserRequest request =
        new CreateUserRequest(10L, "alice@example.com", "alice", "Alice", "Example", null, false);

    assertThatThrownBy(() -> userService.createUser(request))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void createUserShouldRejectDuplicateUsername() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByEmailAndIsDeletedFalse(anyString())).thenReturn(Optional.empty());
    when(userRepository.findByUsernameAndIsDeletedFalse("alice"))
        .thenReturn(Optional.of(new User()));
    CreateUserRequest request =
        new CreateUserRequest(10L, "alice@example.com", "alice", "Alice", "Example", null, false);

    assertThatThrownBy(() -> userService.createUser(request))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void createUserShouldRejectNonAdmin() {
    context("USER", "1", "2", "USER");
    CreateUserRequest request =
        new CreateUserRequest(10L, "alice@example.com", "alice", "Alice", "Example", null, false);

    assertThatThrownBy(() -> userService.createUser(request))
        .isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void createUserShouldRejectMissingAccountContext() {
    context("OWNER", null, "1", "ACCOUNT");
    CreateUserRequest request =
        new CreateUserRequest(10L, "alice@example.com", "alice", "Alice", "Example", null, false);

    assertThatThrownBy(() -> userService.createUser(request))
        .isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void deleteUserShouldSoftDeleteUserInCurrentAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    User user = user(5L, 1L);
    when(userRepository.findByIdAndParentIdAndIsDeletedFalse(5L, 1L)).thenReturn(Optional.of(user));
    when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

    userService.deleteUser(5L);

    assertThat(user.getIsDeleted()).isTrue();
    verify(userRepository).save(user);
  }

  @Test
  void deleteUserShouldRejectUserInOtherAccount() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndParentIdAndIsDeletedFalse(5L, 1L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> userService.deleteUser(5L))
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void deleteUserShouldRejectNonAdmin() {
    context("USER", "1", "2", "USER");

    assertThatThrownBy(() -> userService.deleteUser(5L)).isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void deactivateAccountShouldSoftDeleteAccountAndItsUsers() {
    context("OWNER", "1", "1", "ACCOUNT");
    User account = account(1L);
    when(userRepository.findByIdAndParentIdIsNullAndIsDeletedFalse(1L))
        .thenReturn(Optional.of(account));
    when(userRepository.findByParentIdAndIsDeletedFalse(1L)).thenReturn(List.of());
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
    when(userRepository.findByIdAndParentIdIsNullAndIsDeletedFalse(1L))
        .thenReturn(Optional.empty());

    assertThatThrownBy(() -> userService.deactivateAccount())
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void currentAccountIdShouldRejectInvalidAccountId() {
    context("OWNER", "not-a-number", "1", "ACCOUNT");

    assertThatThrownBy(() -> userService.getUsers()).isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void getUserByIdShouldReturnUser() {
    context("OWNER", "1", "1", "ACCOUNT");
    User user = user(5L, 1L);
    when(userRepository.findByIdAndIsDeletedFalse(5L)).thenReturn(Optional.of(user));

    User result = userService.getUserById(5L);

    assertThat(result).isEqualTo(user);
  }

  @Test
  void getUserByIdShouldReturnEmptyWhenDeleted() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndIsDeletedFalse(5L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> userService.getUserById(5L))
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void getUserByIdShouldRejectNonAdmin() {
    context("USER", "1", "2", "USER");

    assertThatThrownBy(() -> userService.getUserById(5L)).isInstanceOf(AccessDeniedException.class);
  }

  @Test
  void updateUserShouldUpdateFields() {
    context("OWNER", "1", "1", "ACCOUNT");
    User user = user(5L, 1L);
    user.setFirstName("Old");
    user.setLastName("Name");
    user.setUsername("olduser");
    user.setEmail("old@example.com");
    user.setIsHidden(false);
    when(userRepository.findByIdAndIsDeletedFalse(5L)).thenReturn(Optional.of(user));
    when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

    UpdateUserRequest request =
        new UpdateUserRequest("New", "Name", "Middle", "newuser", "new@example.com", true);

    User result = userService.updateUser(5L, request);

    assertThat(result.getFirstName()).isEqualTo("New");
    assertThat(result.getLastName()).isEqualTo("Name");
    assertThat(result.getSurname()).isEqualTo("Middle");
    assertThat(result.getUsername()).isEqualTo("newuser");
    assertThat(result.getEmail()).isEqualTo("new@example.com");
    assertThat(result.getIsHidden()).isTrue();
  }

  @Test
  void updateUserShouldReturnNotFoundWhenMissing() {
    context("OWNER", "1", "1", "ACCOUNT");
    when(userRepository.findByIdAndIsDeletedFalse(5L)).thenReturn(Optional.empty());

    UpdateUserRequest request =
        new UpdateUserRequest("New", "Name", null, "newuser", "new@example.com", false);

    assertThatThrownBy(() -> userService.updateUser(5L, request))
        .isInstanceOf(EntityNotFoundException.class);
  }

  @Test
  void updateUserShouldRejectNonAdmin() {
    context("USER", "1", "2", "USER");
    UpdateUserRequest request =
        new UpdateUserRequest("New", "Name", null, "newuser", "new@example.com", false);

    assertThatThrownBy(() -> userService.updateUser(5L, request))
        .isInstanceOf(AccessDeniedException.class);
  }
}
