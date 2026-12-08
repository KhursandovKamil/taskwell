package com.taskwell.authservice.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.authservice.AuthServiceApplication;
import com.taskwell.authservice.entity.Role;
import com.taskwell.authservice.entity.User;
import com.taskwell.authservice.test.MigrationUtil;
import com.taskwell.authservice.test.TestKeyMaterial;
import java.io.File;
import java.security.KeyPair;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(
    classes = AuthServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:authrepotest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=none",
      "auth.jwt.private-key-location=file:${java.io.tmpdir}/taskwell-auth-user-repo-test/jwt-private.pem",
      "auth.jwt.public-key-location=file:${java.io.tmpdir}/taskwell-auth-user-repo-test/jwt-public.pem"
    })
@Transactional
class UserRepositoryTest {

  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private UserRepository userRepository;

  @BeforeAll
  static void generateTestKeys() throws Exception {
    KeyPair keyPair = TestKeyMaterial.generateRsaKeyPair();
    File privateKeyFile =
        new File(
            System.getProperty("java.io.tmpdir") + "/taskwell-auth-user-repo-test/jwt-private.pem");
    File publicKeyFile =
        new File(
            System.getProperty("java.io.tmpdir") + "/taskwell-auth-user-repo-test/jwt-public.pem");
    TestKeyMaterial.writeKeyPair(privateKeyFile, publicKeyFile, keyPair);
  }

  @BeforeEach
  void setUp() throws Exception {
    jdbcTemplate.execute("DROP TABLE IF EXISTS refresh_tokens");
    jdbcTemplate.execute("DROP TABLE IF EXISTS users");
    MigrationUtil.apply(jdbcTemplate, "V1__create_users_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_refresh_tokens_table.sql");
  }

  @Test
  void saveShouldPersistAccountWithGeneratedId() {
    User account = new User();

    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setUsername("jdoe");
    account.setParentId(null);
    account.setRole(Role.OWNER);

    User saved = userRepository.save(account);
    userRepository.flush();

    assertThat(saved.getId()).isNotNull();

    Optional<User> found = userRepository.findById(saved.getId());

    assertThat(found).isPresent();
    assertThat(found.get().getEmail()).isEqualTo("owner@example.com");
    assertThat(found.get().getUsername()).isEqualTo("jdoe");
    assertThat(found.get().getParentId()).isNull();
    assertThat(found.get().getRole()).isEqualTo(Role.OWNER);
  }

  @Test
  void findByUsernameShouldReturnUserWhenExists() {
    User account = new User();

    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setUsername("jdoe");
    account.setRole(Role.OWNER);

    userRepository.save(account);

    Optional<User> found = userRepository.findByUsername("jdoe");

    assertThat(found).isPresent();
    assertThat(found.get().getEmail()).isEqualTo("owner@example.com");
  }

  @Test
  void findByUsernameShouldReturnEmptyWhenMissing() {
    assertThat(userRepository.findByUsername("unknown")).isEmpty();
  }

  @Test
  void findByEmailShouldReturnUserWhenExists() {
    User account = new User();

    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setUsername("jdoe");
    account.setRole(Role.OWNER);

    userRepository.save(account);

    Optional<User> found = userRepository.findByEmail("owner@example.com");

    assertThat(found).isPresent();
    assertThat(found.get().getUsername()).isEqualTo("jdoe");
  }

  @Test
  void findByEmailShouldReturnEmptyWhenMissing() {
    assertThat(userRepository.findByEmail("unknown@example.com")).isEmpty();
  }

  @Test
  void findByIdAndParentIdIsNullShouldReturnOnlyAccounts() {
    User account = new User();

    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setUsername("jdoe");
    account.setRole(Role.OWNER);
    User savedAccount = userRepository.save(account);

    User user = new User();

    user.setEmail("user@example.com");
    user.setPasswordHash("hash");
    user.setUsername("jsmith");
    user.setParentId(savedAccount.getId());
    user.setRole(Role.USER);
    userRepository.save(user);
    userRepository.flush();

    Optional<User> foundAccount = userRepository.findByIdAndParentIdIsNull(savedAccount.getId());

    assertThat(foundAccount).isPresent();
    assertThat(foundAccount.get().getRole()).isEqualTo(Role.OWNER);

    Optional<User> foundUser = userRepository.findByIdAndParentIdIsNull(user.getId());

    assertThat(foundUser).isEmpty();
  }

  @Test
  void findByParentIdShouldReturnUsersOfAccountOnly() {
    User account = new User();

    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setUsername("jdoe");
    account.setRole(Role.OWNER);
    User savedAccount = userRepository.save(account);

    User otherAccount = new User();

    otherAccount.setEmail("other@example.com");
    otherAccount.setPasswordHash("hash");
    otherAccount.setUsername("oo");
    otherAccount.setRole(Role.OWNER);
    User savedOther = userRepository.save(otherAccount);

    User user1 = new User();

    user1.setEmail("user1@example.com");
    user1.setPasswordHash("hash");
    user1.setUsername("user1");
    user1.setParentId(savedAccount.getId());
    user1.setRole(Role.ADMIN);

    User user2 = new User();

    user2.setEmail("user2@example.com");
    user2.setPasswordHash("hash");
    user2.setUsername("user2");
    user2.setParentId(savedAccount.getId());
    user2.setRole(Role.USER);

    User otherUser = new User();

    otherUser.setEmail("otheruser@example.com");
    otherUser.setPasswordHash("hash");
    otherUser.setUsername("otheruser");
    otherUser.setParentId(savedOther.getId());
    otherUser.setRole(Role.USER);

    userRepository.save(user1);
    userRepository.save(user2);
    userRepository.save(otherUser);
    userRepository.flush();

    List<User> users = userRepository.findByParentId(savedAccount.getId());

    assertThat(users).hasSize(2);
    assertThat(users)
        .extracting(User::getEmail)
        .containsExactlyInAnyOrder("user1@example.com", "user2@example.com");

    List<User> otherUsers = userRepository.findByParentId(savedOther.getId());

    assertThat(otherUsers).hasSize(1);
    assertThat(otherUsers.get(0).getEmail()).isEqualTo("otheruser@example.com");
  }

  @Test
  void findByParentIdShouldReturnEmptyWhenAccountHasNoUsers() {
    User account = new User();

    account.setEmail("owner@example.com");
    account.setPasswordHash("hash");
    account.setUsername("jdoe");
    account.setRole(Role.OWNER);

    User saved = userRepository.save(account);

    assertThat(userRepository.findByParentId(saved.getId())).isEmpty();
  }
}
