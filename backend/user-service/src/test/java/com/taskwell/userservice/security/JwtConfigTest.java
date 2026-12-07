package com.taskwell.userservice.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.security.interfaces.RSAPublicKey;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;

class JwtConfigTest {

  @Test
  void loadPublicKeyShouldLoadRsaPublicKeyFromPem() throws Exception {
    RSAPublicKey key = JwtConfig.loadPublicKey(new ClassPathResource("keys/jwt-public.pem"));

    assertThat(key).isNotNull();
    assertThat(key.getAlgorithm()).isEqualTo("RSA");
    assertThat(key.getEncoded()).isNotEmpty();
  }
}
