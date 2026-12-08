package com.taskwell.authservice.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.authservice.AuthServiceApplication;
import com.taskwell.authservice.entity.RefreshToken;
import com.taskwell.authservice.test.MigrationUtil;
import com.taskwell.authservice.test.TestKeyMaterial;
import java.io.File;
import java.security.KeyPair;
import java.time.LocalDateTime;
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
      "auth.jwt.private-key-location=file:${java.io.tmpdir}/taskwell-auth-repository-test/jwt-private.pem",
      "auth.jwt.public-key-location=file:${java.io.tmpdir}/taskwell-auth-repository-test/jwt-public.pem"
    })
@Transactional
class RefreshTokenRepositoryTest {

  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private RefreshTokenRepository refreshTokenRepository;

  @BeforeAll
  static void generateTestKeys() throws Exception {
    KeyPair keyPair = TestKeyMaterial.generateRsaKeyPair();
    File privateKeyFile =
        new File(
            System.getProperty("java.io.tmpdir")
                + "/taskwell-auth-repository-test/jwt-private.pem");
    File publicKeyFile =
        new File(
            System.getProperty("java.io.tmpdir") + "/taskwell-auth-repository-test/jwt-public.pem");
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
  void saveShouldPersistTokenWithGeneratedId() {
    RefreshToken token = new RefreshToken();

    token.setSubjectId(42L);
    token.setTokenHash("hash-one");
    token.setExpiresAt(LocalDateTime.now().plusDays(7));
    token.setIpAddress("127.0.0.1");
    token.setUserAgent("test-agent");

    RefreshToken saved = refreshTokenRepository.save(token);
    refreshTokenRepository.flush();

    assertThat(saved.getId()).isNotNull();
    assertThat(saved.getInsertedOn()).isNotNull();

    Optional<RefreshToken> found = refreshTokenRepository.findById(saved.getId());

    assertThat(found).isPresent();
    assertThat(found.get().getTokenHash()).isEqualTo("hash-one");
    assertThat(found.get().getSubjectId()).isEqualTo(42L);
    assertThat(found.get().getRevokedAt()).isNull();
  }

  @Test
  void findByTokenHashShouldReturnTokenWhenExists() {
    RefreshToken token = new RefreshToken();

    token.setSubjectId(7L);
    token.setTokenHash("hash-two");
    token.setExpiresAt(LocalDateTime.now().plusDays(7));

    refreshTokenRepository.save(token);
    refreshTokenRepository.flush();

    Optional<RefreshToken> found = refreshTokenRepository.findByTokenHash("hash-two");

    assertThat(found).isPresent();
    assertThat(found.get().getSubjectId()).isEqualTo(7L);
  }

  @Test
  void findByTokenHashShouldReturnEmptyWhenMissing() {
    assertThat(refreshTokenRepository.findByTokenHash("unknown")).isEmpty();
  }

  @Test
  void deleteBySubjectIdShouldRemoveAllTokensForSubject() {
    RefreshToken token1 = new RefreshToken();

    token1.setSubjectId(1L);
    token1.setTokenHash("hash-1");
    token1.setExpiresAt(LocalDateTime.now().plusDays(7));

    RefreshToken token2 = new RefreshToken();

    token2.setSubjectId(1L);
    token2.setTokenHash("hash-2");
    token2.setExpiresAt(LocalDateTime.now().plusDays(7));

    RefreshToken token3 = new RefreshToken();

    token3.setSubjectId(2L);
    token3.setTokenHash("hash-3");
    token3.setExpiresAt(LocalDateTime.now().plusDays(7));

    refreshTokenRepository.save(token1);
    refreshTokenRepository.save(token2);
    refreshTokenRepository.save(token3);
    refreshTokenRepository.flush();

    refreshTokenRepository.deleteBySubjectId(1L);

    assertThat(refreshTokenRepository.findByTokenHash("hash-1")).isEmpty();
    assertThat(refreshTokenRepository.findByTokenHash("hash-2")).isEmpty();
    assertThat(refreshTokenRepository.findByTokenHash("hash-3")).isPresent();
  }
}
