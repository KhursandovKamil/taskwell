package com.taskwell.taskservice.audit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.security.JwtTestContextInitializer;
import com.taskwell.task.security.JwtTestKeys;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    classes = TaskServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class AuditLoggingAspectTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private AuditLogRepository auditLogRepository;
  @Autowired private JdbcTemplate jdbcTemplate;

  @BeforeEach
  void setUp() throws Exception {
    // H2 mem database persists across tests in one JVM; reset the schema from
    // the migration file before each test.
    jdbcTemplate.execute("DROP TABLE IF EXISTS audit_log");
    ClassPathResource migration =
        new ClassPathResource("db/migration/V3__create_audit_log_table.sql");
    String sql = new String(migration.getInputStream().readAllBytes(), StandardCharsets.UTF_8);

    jdbcTemplate.execute(sql);
    auditLogRepository.deleteAll();
  }

  @Test
  void smokeEndpointInsertsAuditRowAutomatically() throws Exception {
    mockMvc
        .perform(get("/tasks/smoke").header("Authorization", bearerToken()))
        .andExpect(status().isOk());

    List<AuditLog> logs = auditLogRepository.findAll();

    assertThat(logs).hasSize(1);

    AuditLog log = logs.get(0);

    assertThat(log.getMethod()).isEqualTo("GET");
    assertThat(log.getRequestUrl()).isEqualTo("/tasks/smoke");
    assertThat(log.getStatus()).isEqualTo(200);
    assertThat(log.getInsertedOn()).isNotNull();
  }

  @Test
  void secondEndpointInsertsSecondAuditRowProvingGlobalAspect() throws Exception {
    mockMvc
        .perform(get("/tasks/ping").header("Authorization", bearerToken()))
        .andExpect(status().isOk());

    List<AuditLog> logs = auditLogRepository.findAll();

    assertThat(logs).hasSize(1);
    assertThat(logs.get(0).getRequestUrl()).isEqualTo("/tasks/ping");
  }

  private String bearerToken() throws Exception {
    return "Bearer "
        + JwtTestKeys.signJwt(
            JwtTestContextInitializer.getTestKeyPair(), "subject-1", "1", "OWNER", "USER", 900);
  }
}
