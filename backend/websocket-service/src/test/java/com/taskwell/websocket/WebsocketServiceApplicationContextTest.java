package com.taskwell.websocket;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.websocket.security.JwtTestContextInitializer;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ContextConfiguration;

@SpringBootTest(classes = WebsocketServiceApplication.class)
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class WebsocketServiceApplicationContextTest {

  @Autowired private ApplicationContext context;

  @Test
  void contextLoads() {
    assertThat(context).isNotNull();
  }

  @Test
  void noDatabaseDependency() {
    assertThat(context.containsBean("dataSource")).isFalse();
  }
}
