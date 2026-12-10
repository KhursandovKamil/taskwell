package com.taskwell.task.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.task.TaskServiceApplication;
import com.taskwell.task.security.JwtTestContextInitializer;
import com.taskwell.task.test.MigrationUtil;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;

@SpringBootTest(
    classes = TaskServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:exportindexdb;DB_CLOSE_DELAY=-1",
      "spring.jpa.hibernate.ddl-auto=create-drop"
    })
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class TaskExportOrderIndexTest {

  @Autowired private JdbcTemplate jdbcTemplate;

  @Test
  void indexesAnAccountsTasksInExportOrderInBothTheEntitySchemaAndTheMigration() throws Exception {
    List<String> exportOrder = List.of("ACCOUNT_ID ASC", "UPDATED_ON DESC", "ID ASC");

    assertThat(indexedColumns()).isEqualTo(exportOrder);

    jdbcTemplate.execute("DROP INDEX idx_tasks_account_export_order");
    MigrationUtil.apply(jdbcTemplate, "V5__add_export_order_index_to_tasks_table.sql");

    assertThat(indexedColumns()).isEqualTo(exportOrder);
  }

  private List<String> indexedColumns() {
    return jdbcTemplate.queryForList(
        "SELECT column_name || ' ' || ordering_specification FROM information_schema.index_columns"
            + " WHERE index_name = 'IDX_TASKS_ACCOUNT_EXPORT_ORDER' ORDER BY ordinal_position",
        String.class);
  }
}
