package com.taskwell.userservice.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Properties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.config.YamlPropertiesFactoryBean;
import org.springframework.core.io.ClassPathResource;

class DatabaseConfigTest {

  @Test
  void datasourcePointsToUsersDb() {
    Properties props = yamlProperties("application.yaml");

    assertThat(props.getProperty("spring.datasource.url"))
        .isEqualTo("jdbc:postgresql://localhost:5432/users_db");
    assertThat(props.getProperty("spring.datasource.username")).isEqualTo("taskwell");
    assertThat(props.getProperty("spring.datasource.password")).isEqualTo("taskwell");
  }

  @Test
  void hibernateDdlAutoIsUpdateForUsersDb() {
    Properties props = yamlProperties("application.yaml");

    assertThat(props.getProperty("spring.jpa.hibernate.ddl-auto")).isEqualTo("update");
  }

  @Test
  void applicationNameIsUserService() {
    Properties props = yamlProperties("application.yaml");

    assertThat(props.getProperty("spring.application.name")).isEqualTo("user-service");
  }

  @Test
  void flywayIsEnabledForVersionedMigrations() {
    Properties props = yamlProperties("application.yaml");

    assertThat(props.getProperty("spring.flyway.enabled")).isEqualTo("true");
  }

  @Test
  void flywayLocationsPointToDbMigration() {
    Properties props = yamlProperties("application.yaml");

    assertThat(props.getProperty("spring.flyway.locations")).isEqualTo("classpath:db/migration");
  }

  private Properties yamlProperties(String file) {
    YamlPropertiesFactoryBean factory = new YamlPropertiesFactoryBean();
    factory.setResources(new ClassPathResource(file));
    return factory.getObject();
  }
}
