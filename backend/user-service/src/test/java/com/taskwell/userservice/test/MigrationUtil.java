package com.taskwell.userservice.test;

import java.nio.charset.StandardCharsets;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;

public final class MigrationUtil {

  private MigrationUtil() {}

  public static void apply(JdbcTemplate jdbcTemplate, String file) throws Exception {
    ClassPathResource resource = new ClassPathResource("db/migration/" + file);
    String sql = new String(resource.getInputStream().readAllBytes(), StandardCharsets.UTF_8);

    for (String statement : sql.split(";")) {
      String trimmed = statement.trim();

      if (!trimmed.isEmpty()) {
        jdbcTemplate.execute(trimmed);
      }
    }
  }
}
