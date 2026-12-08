package com.taskwell.authservice;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.authservice.test.TestKeyMaterial;
import java.io.File;
import java.security.KeyPair;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    classes = AuthServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:authtest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "auth.jwt.private-key-location=file:${java.io.tmpdir}/taskwell-auth-app/jwt-private.pem",
      "auth.jwt.public-key-location=file:${java.io.tmpdir}/taskwell-auth-app/jwt-public.pem"
    })
@AutoConfigureMockMvc
class AuthServiceApplicationTest {

  @Autowired private MockMvc mockMvc;

  @BeforeAll
  static void setUp() throws Exception {
    KeyPair keyPair = TestKeyMaterial.generateRsaKeyPair();
    File privateKeyFile =
        new File(System.getProperty("java.io.tmpdir") + "/taskwell-auth-app/jwt-private.pem");
    File publicKeyFile =
        new File(System.getProperty("java.io.tmpdir") + "/taskwell-auth-app/jwt-public.pem");
    TestKeyMaterial.writeKeyPair(privateKeyFile, publicKeyFile, keyPair);
  }

  @Test
  void applicationContextShouldLoad() {}

  @Test
  void healthEndpointShouldReturnOk() throws Exception {
    mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
  }
}
