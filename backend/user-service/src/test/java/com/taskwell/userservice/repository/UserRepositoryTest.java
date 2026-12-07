package com.taskwell.userservice.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.userservice.UserServiceApplication;
import com.taskwell.userservice.entity.Role;
import com.taskwell.userservice.entity.User;
import com.taskwell.userservice.test.MigrationUtil;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(
    classes = UserServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:userrepotest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=none"
    })
@Transactional
class UserRepositoryTest {

  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private UserRepository userRepository;

  @BeforeEach
  void setUp() throws Exception {
    jdbcTemplate.execute("DROP TABLE IF EXISTS users");
    MigrationUtil.apply(jdbcTemplate, "V1__create_users_table.sql");
  }

  @Test
  void findByParentIdAndIsDeletedFalseAndIsHiddenFalseShouldReturnVisibleUsersOfAccountOnly() {
    User account = new User();
    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setFirstName("Jane");
    account.setLastName("Doe");
    account.setRole(Role.OWNER);
    User savedAccount = userRepository.save(account);

    User otherAccount = new User();
    otherAccount.setEmail("other@example.com");
    otherAccount.setPasswordHash("hash");
    otherAccount.setFirstName("Other");
    otherAccount.setLastName("Owner");
    otherAccount.setRole(Role.OWNER);
    User savedOther = userRepository.save(otherAccount);

    User visibleUser = new User();
    visibleUser.setEmail("user1@example.com");
    visibleUser.setPasswordHash("hash");
    visibleUser.setFirstName("User");
    visibleUser.setLastName("One");
    visibleUser.setParentId(savedAccount.getId());
    visibleUser.setRole(Role.USER);

    User deletedUser = new User();
    deletedUser.setEmail("deleted@example.com");
    deletedUser.setPasswordHash("hash");
    deletedUser.setFirstName("Deleted");
    deletedUser.setLastName("User");
    deletedUser.setParentId(savedAccount.getId());
    deletedUser.setRole(Role.USER);
    deletedUser.setIsDeleted(true);

    User hiddenUser = new User();
    hiddenUser.setEmail("hidden@example.com");
    hiddenUser.setPasswordHash("hash");
    hiddenUser.setFirstName("Hidden");
    hiddenUser.setLastName("User");
    hiddenUser.setParentId(savedAccount.getId());
    hiddenUser.setRole(Role.USER);
    hiddenUser.setIsHidden(true);

    User otherAccountUser = new User();
    otherAccountUser.setEmail("otheruser@example.com");
    otherAccountUser.setPasswordHash("hash");
    otherAccountUser.setFirstName("Other");
    otherAccountUser.setLastName("User");
    otherAccountUser.setParentId(savedOther.getId());
    otherAccountUser.setRole(Role.USER);

    userRepository.save(visibleUser);
    userRepository.save(deletedUser);
    userRepository.save(hiddenUser);
    userRepository.save(otherAccountUser);
    userRepository.flush();

    List<User> users =
        userRepository.findByParentIdAndIsDeletedFalseAndIsHiddenFalse(savedAccount.getId());

    assertThat(users).hasSize(1);
    assertThat(users.get(0).getEmail()).isEqualTo("user1@example.com");

    List<User> otherUsers =
        userRepository.findByParentIdAndIsDeletedFalseAndIsHiddenFalse(savedOther.getId());
    assertThat(otherUsers).hasSize(1);
    assertThat(otherUsers.get(0).getEmail()).isEqualTo("otheruser@example.com");
  }

  @Test
  void
      findByParentIdAndIsDeletedFalseAndIsHiddenFalseShouldReturnEmptyWhenAccountHasNoVisibleUsers() {
    User account = new User();
    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setFirstName("Jane");
    account.setLastName("Doe");
    account.setRole(Role.OWNER);
    User saved = userRepository.save(account);

    assertThat(userRepository.findByParentIdAndIsDeletedFalseAndIsHiddenFalse(saved.getId()))
        .isEmpty();
  }

  @Test
  void findByIdAndParentIdIsNullAndIsDeletedFalseAndIsHiddenFalseShouldReturnOnlyVisibleAccounts() {
    User account = new User();
    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setFirstName("Jane");
    account.setLastName("Doe");
    account.setRole(Role.OWNER);
    User savedAccount = userRepository.save(account);

    User deletedAccount = new User();
    deletedAccount.setEmail("deleted@example.com");
    deletedAccount.setPasswordHash("hash");
    deletedAccount.setFirstName("Deleted");
    deletedAccount.setLastName("Account");
    deletedAccount.setRole(Role.OWNER);
    deletedAccount.setIsDeleted(true);
    userRepository.save(deletedAccount);

    User hiddenAccount = new User();
    hiddenAccount.setEmail("hidden@example.com");
    hiddenAccount.setPasswordHash("hash");
    hiddenAccount.setFirstName("Hidden");
    hiddenAccount.setLastName("Account");
    hiddenAccount.setRole(Role.OWNER);
    hiddenAccount.setIsHidden(true);
    userRepository.save(hiddenAccount);

    User user = new User();
    user.setEmail("user@example.com");
    user.setPasswordHash("hash");
    user.setFirstName("John");
    user.setLastName("Smith");
    user.setParentId(savedAccount.getId());
    user.setRole(Role.USER);
    userRepository.save(user);
    userRepository.flush();

    Optional<User> foundAccount =
        userRepository.findByIdAndParentIdIsNullAndIsDeletedFalseAndIsHiddenFalse(
            savedAccount.getId());
    assertThat(foundAccount).isPresent();
    assertThat(foundAccount.get().getRole()).isEqualTo(Role.OWNER);

    Optional<User> foundDeleted =
        userRepository.findByIdAndParentIdIsNullAndIsDeletedFalseAndIsHiddenFalse(
            deletedAccount.getId());
    assertThat(foundDeleted).isEmpty();

    Optional<User> foundHidden =
        userRepository.findByIdAndParentIdIsNullAndIsDeletedFalseAndIsHiddenFalse(
            hiddenAccount.getId());
    assertThat(foundHidden).isEmpty();

    Optional<User> foundUser =
        userRepository.findByIdAndParentIdIsNullAndIsDeletedFalseAndIsHiddenFalse(user.getId());
    assertThat(foundUser).isEmpty();
  }

  @Test
  void findByEmailShouldReturnUserWhenExists() {
    User account = new User();
    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setFirstName("Jane");
    account.setLastName("Doe");
    account.setRole(Role.OWNER);
    userRepository.save(account);

    Optional<User> found =
        userRepository.findByEmailAndIsDeletedFalseAndIsHiddenFalse("owner@example.com");

    assertThat(found).isPresent();
    assertThat(found.get().getFirstName()).isEqualTo("Jane");
    assertThat(found.get().getParentId()).isNull();
  }

  @Test
  void findByEmailShouldReturnEmptyWhenMissing() {
    assertThat(userRepository.findByEmailAndIsDeletedFalseAndIsHiddenFalse("unknown@example.com"))
        .isEmpty();
  }

  @Test
  void findByEmailShouldReturnEmptyWhenUserIsDeleted() {
    User account = new User();
    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setFirstName("Jane");
    account.setLastName("Doe");
    account.setRole(Role.OWNER);
    account.setIsDeleted(true);
    userRepository.save(account);

    assertThat(userRepository.findByEmailAndIsDeletedFalseAndIsHiddenFalse("owner@example.com"))
        .isEmpty();
  }

  @Test
  void findByEmailShouldReturnEmptyWhenUserIsHidden() {
    User account = new User();
    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setFirstName("Jane");
    account.setLastName("Doe");
    account.setRole(Role.OWNER);
    account.setIsHidden(true);
    userRepository.save(account);

    assertThat(userRepository.findByEmailAndIsDeletedFalseAndIsHiddenFalse("owner@example.com"))
        .isEmpty();
  }

  @Test
  void findByEmailShouldReturnVisibleUserWhenNotDeletedAndNotHidden() {
    User account = new User();
    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setFirstName("Jane");
    account.setLastName("Doe");
    account.setRole(Role.OWNER);
    userRepository.save(account);

    Optional<User> found =
        userRepository.findByEmailAndIsDeletedFalseAndIsHiddenFalse("owner@example.com");

    assertThat(found).isPresent();
    assertThat(found.get().getEmail()).isEqualTo("owner@example.com");
  }
}
