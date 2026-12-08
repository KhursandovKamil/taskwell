package com.taskwell.authservice.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.authservice.AuthServiceApplication;
import com.taskwell.authservice.test.TestKeyMaterial;
import java.io.File;
import java.security.KeyPair;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootTest(
    classes = AuthServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:authtest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "auth.jwt.private-key-location=file:${java.io.tmpdir}/taskwell-security-config-test/jwt-private.pem",
      "auth.jwt.public-key-location=file:${java.io.tmpdir}/taskwell-security-config-test/jwt-public.pem"
    })
class SecurityConfigTest {

  @Autowired private PasswordEncoder passwordEncoder;

  @BeforeAll
  static void setUp() throws Exception {
    KeyPair keyPair = TestKeyMaterial.generateRsaKeyPair();
    File privateKeyFile =
        new File(
            System.getProperty("java.io.tmpdir")
                + "/taskwell-security-config-test/jwt-private.pem");
    File publicKeyFile =
        new File(
            System.getProperty("java.io.tmpdir") + "/taskwell-security-config-test/jwt-public.pem");
    TestKeyMaterial.writeKeyPair(privateKeyFile, publicKeyFile, keyPair);
  }

  @Test
  void passwordEncoderShouldBeRegisteredFromSecurityConfig() {
    assertThat(passwordEncoder).isNotNull();
  }

  @Test
  void passwordEncoderShouldUseArgon2idFromEnvironmentConfiguration() {
    String encoded = passwordEncoder.encode("password");

    assertThat(encoded).startsWith("$argon2id$");
    assertThat(encoded).contains("m=65536,t=3,p=1");
  }

  @Test
  void passwordEncoderShouldVerifyCorrectPasswordAndRejectWrongPassword() {
    String encoded = passwordEncoder.encode("password");

    assertThat(passwordEncoder.matches("password", encoded)).isTrue();
    assertThat(passwordEncoder.matches("wrong", encoded)).isFalse();
  }

  @Test
  void passwordEncoderShouldReflectConfiguredParameters() {
    SecurityConfig config = new SecurityConfig();
    PasswordEncoder encoder = config.passwordEncoder(16, 32, 2, 1024, 4);

    String encoded = encoder.encode("password");

    assertThat(encoded).startsWith("$argon2id$");
    assertThat(encoded).contains("m=1024,t=4,p=2");
    assertThat(encoder.matches("password", encoded)).isTrue();
    assertThat(encoder.matches("wrong", encoded)).isFalse();
  }
}
