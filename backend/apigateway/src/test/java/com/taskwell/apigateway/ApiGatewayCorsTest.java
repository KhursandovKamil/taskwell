package com.taskwell.apigateway;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.gateway.config.GlobalCorsProperties;

@SpringBootTest
class ApiGatewayCorsTest {

  @Autowired private GlobalCorsProperties globalCorsProperties;

  @Test
  void corsExposesContentDispositionSoTheFrontendCanReadTheFilename() {
    assertThat(globalCorsProperties.getCorsConfigurations().get("/**").getExposedHeaders())
        .containsExactly("Content-Disposition");
  }
}
