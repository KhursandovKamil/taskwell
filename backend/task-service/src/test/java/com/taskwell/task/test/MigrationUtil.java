package com.taskwell.task.test;

import java.nio.charset.StandardCharsets;

import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Applies the service's Flyway migration SQL directly to the test database.
 * (Boot 4.1.2 in this environment ships no Flyway auto-configuration, so the
 * schema is bootstrapped from the migration files in tests.)
 */
public final class MigrationUtil {

    private MigrationUtil() {
    }

    public static void apply(JdbcTemplate jdbcTemplate, String file) throws Exception {
        ClassPathResource resource = new ClassPathResource("db/migration/" + file);
        String sql = new String(resource.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        jdbcTemplate.execute(sql);
    }
}
