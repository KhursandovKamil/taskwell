package com.taskwell.userservice.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.taskwell.userservice.UserServiceApplication;
import java.security.KeyPair;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.test.context.ContextConfiguration;

@SpringBootTest(
    classes = UserServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:usertest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=create-drop",
      "spring.flyway.enabled=false"
    })
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class SecurityConfigTest {

  @Autowired private ApplicationContext applicationContext;

  @Test
  void securityBeansShouldBeRegistered() {
    assertThat(applicationContext.getBean(JwtDecoder.class)).isNotNull();
    assertThat(applicationContext.getBean(JwtAuthenticationConverter.class)).isNotNull();
    assertThat(applicationContext.getBean(SecurityFilterChain.class)).isNotNull();
  }

  @Test
  void jwtDecoderShouldVerifyTokenSignedWithRuntimeLoadedPublicKey() throws Exception {
    JwtDecoder decoder = applicationContext.getBean(JwtDecoder.class);
    KeyPair keyPair = JwtTestContextInitializer.getTestKeyPair();

    SignedJWT signedJWT =
        new SignedJWT(
            new JWSHeader(JWSAlgorithm.RS256),
            new JWTClaimsSet.Builder().subject("subject-1").build());
    signedJWT.sign(new RSASSASigner(keyPair.getPrivate()));

    Jwt jwt = decoder.decode(signedJWT.serialize());
    assertThat(jwt.getSubject()).isEqualTo("subject-1");
  }
}
