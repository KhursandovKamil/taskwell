package com.taskwell.userservice.migration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.taskwell.userservice.UserServiceApplication;
import com.taskwell.userservice.security.JwtTestContextInitializer;
import com.taskwell.userservice.test.MigrationUtil;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(
    classes = UserServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:usermigrationtest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=none",
      "spring.flyway.enabled=false"
    })
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
@Transactional
class MigrationTest {

  @Autowired private JdbcTemplate jdbcTemplate;

  @BeforeEach
  void setUp() throws Exception {
    jdbcTemplate.execute("DROP TABLE IF EXISTS profiles");
    jdbcTemplate.execute("DROP TABLE IF EXISTS users");
    MigrationUtil.apply(jdbcTemplate, "V1__create_users_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__create_profiles_table.sql");
  }

  @Test
  void usersTableHasSpecifiedColumns() {
    List<String> columns =
        jdbcTemplate.queryForList(
            """
            SELECT column_name FROM information_schema.columns
            WHERE table_schema = 'PUBLIC' AND table_name = 'USERS' ORDER BY ordinal_position
            """,
            String.class);

    assertThat(columns)
        .containsExactly(
            "ID",
            "PARENT_ID",
            "FIRST_NAME",
            "LAST_NAME",
            "SURNAME",
            "EMAIL",
            "USERNAME",
            "IS_DELETED",
            "INSERTED_ON",
            "UPDATED_ON");
  }

  @Test
  void usersTableColumnsHaveExpectedNullability() {
    assertThat(nullable("USERS", "IS_DELETED")).isEqualTo("NO");
    assertThat(nullable("USERS", "EMAIL")).isEqualTo("NO");
    assertThat(nullable("USERS", "USERNAME")).isEqualTo("NO");
    assertThat(nullable("USERS", "FIRST_NAME")).isEqualTo("NO");
    assertThat(nullable("USERS", "LAST_NAME")).isEqualTo("NO");
    assertThat(nullable("USERS", "SURNAME")).isEqualTo("YES");
    assertThat(nullable("USERS", "PARENT_ID")).isEqualTo("YES");
  }

  @Test
  void usersEmailAndUsernameAreUnique() {
    jdbcTemplate.update(
        """
        INSERT INTO users (first_name, last_name, email, username, is_deleted, inserted_on, updated_on)
        VALUES ('John', 'Doe', 'john@example.com', 'johndoe', false, TIMESTAMP '2024-01-01 00:00:00', TIMESTAMP '2024-01-01 00:00:00')
        """);

    assertThatThrownBy(() ->
            jdbcTemplate.update(
                """
                INSERT INTO users (first_name, last_name, email, username, is_deleted, inserted_on, updated_on)
                VALUES ('John', 'Doe', 'john@example.com', 'johndoe2', false, TIMESTAMP '2024-01-01 00:00:00', TIMESTAMP '2024-01-01 00:00:00')
                """))
        .isInstanceOf(DataIntegrityViolationException.class);

    assertThatThrownBy(() ->
            jdbcTemplate.update(
                """
                INSERT INTO users (first_name, last_name, email, username, is_deleted, inserted_on, updated_on)
                VALUES ('Jane', 'Doe', 'jane@example.com', 'johndoe', false, TIMESTAMP '2024-01-01 00:00:00', TIMESTAMP '2024-01-01 00:00:00')
                """))
        .isInstanceOf(DataIntegrityViolationException.class);
  }

  @Test
  void profilesTableHasSpecifiedColumns() {
    List<String> columns =
        jdbcTemplate.queryForList(
            """
            SELECT column_name FROM information_schema.columns
            WHERE table_schema = 'PUBLIC' AND table_name = 'PROFILES' ORDER BY ordinal_position
            """,
            String.class);

    assertThat(columns)
        .containsExactly(
            "ID",
            "ADDRESS",
            "COUNTRY_CODE",
            "CITY",
            "LINKEDIN_URL",
            "FACEBOOK_URL",
            "WEBSITE",
            "BIO",
            "PHONE",
            "INSERTED_ON",
            "UPDATED_ON");
  }

  @Test
  void profilesPhoneIsMandatoryAndOtherFieldsOptional() {
    assertThat(nullable("PROFILES", "PHONE")).isEqualTo("NO");
    assertThat(nullable("PROFILES", "ADDRESS")).isEqualTo("YES");
    assertThat(nullable("PROFILES", "COUNTRY_CODE")).isEqualTo("YES");
    assertThat(nullable("PROFILES", "CITY")).isEqualTo("YES");
    assertThat(nullable("PROFILES", "LINKEDIN_URL")).isEqualTo("YES");
    assertThat(nullable("PROFILES", "FACEBOOK_URL")).isEqualTo("YES");
    assertThat(nullable("PROFILES", "WEBSITE")).isEqualTo("YES");
    assertThat(nullable("PROFILES", "BIO")).isEqualTo("YES");
  }

  @Test
  void profilesIdReferencesUsersId() {
    assertThatThrownBy(() ->
            jdbcTemplate.update(
                """
                INSERT INTO profiles (id, phone, inserted_on, updated_on)
                VALUES (999, '+15550001234', TIMESTAMP '2024-01-01 00:00:00', TIMESTAMP '2024-01-01 00:00:00')
                """))
        .isInstanceOf(DataIntegrityViolationException.class);
  }

  private String nullable(String table, String column) {
    return jdbcTemplate.queryForObject(
        """
        SELECT is_nullable FROM information_schema.columns
        WHERE table_schema = 'PUBLIC' AND table_name = ? AND column_name = ?
        """,
        String.class,
        table,
        column);
  }
}
