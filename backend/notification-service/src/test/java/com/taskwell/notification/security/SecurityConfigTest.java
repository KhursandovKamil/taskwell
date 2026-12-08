package com.taskwell.notification.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.taskwell.notification.NotificationServiceApplication;
import java.security.KeyPair;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.test.context.ContextConfiguration;

@SpringBootTest(
    classes = NotificationServiceApplication.class,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:notificationsecuritytest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=create-drop"
    })
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class SecurityConfigTest {

  @Autowired private ApplicationContext applicationContext;

  @Test
  void securityBeansShouldBeRegistered() {
    assertThat(applicationContext.getBean(JwtDecoder.class)).isNotNull();
    assertThat(applicationContext.getBean(SecurityFilterChain.class)).isNotNull();
  }

  @Test
  void jwtDecoderShouldVerifyTokenSignedWithTestPublicKey() throws Exception {
    JwtDecoder decoder = applicationContext.getBean(JwtDecoder.class);
    KeyPair keyPair = JwtTestContextInitializer.getTestKeyPair();

    SignedJWT signedJWT =
        new SignedJWT(
            new JWSHeader(JWSAlgorithm.RS256),
            new JWTClaimsSet.Builder()
                .subject("subject-1")
                .claim("account_id", "account-1")
                .claim("role", "OWNER")
                .claim("type", "USER")
                .build());
    signedJWT.sign(new RSASSASigner(keyPair.getPrivate()));

    Jwt jwt = decoder.decode(signedJWT.serialize());
    assertThat(jwt.getSubject()).isEqualTo("subject-1");
    assertThat(jwt.getClaims().get("account_id")).isEqualTo("account-1");
  }

  @Test
  void jwtDecoderShouldRejectExpiredToken() throws Exception {
    JwtDecoder decoder = applicationContext.getBean(JwtDecoder.class);
    KeyPair keyPair = JwtTestContextInitializer.getTestKeyPair();

    SignedJWT signedJWT =
        new SignedJWT(
            new JWSHeader(JWSAlgorithm.RS256),
            new JWTClaimsSet.Builder()
                .subject("subject-1")
                .issueTime(new java.util.Date(System.currentTimeMillis() - 600_000))
                .expirationTime(new java.util.Date(System.currentTimeMillis() - 300_000))
                .build());
    signedJWT.sign(new RSASSASigner(keyPair.getPrivate()));

    assertThatThrownBy(() -> decoder.decode(signedJWT.serialize()))
        .isInstanceOf(JwtException.class);
  }

  @Test
  void jwtDecoderShouldRejectTamperedToken() throws Exception {
    JwtDecoder decoder = applicationContext.getBean(JwtDecoder.class);
    KeyPair keyPair = JwtTestContextInitializer.getTestKeyPair();

    SignedJWT signedJWT =
        new SignedJWT(
            new JWSHeader(JWSAlgorithm.RS256),
            new JWTClaimsSet.Builder().subject("subject-1").build());
    signedJWT.sign(new RSASSASigner(keyPair.getPrivate()));

    String serialized = signedJWT.serialize();
    char c = serialized.charAt(5);
    String tampered = serialized.substring(0, 5) + (c == 'A' ? 'B' : 'A') + serialized.substring(6);

    assertThatThrownBy(() -> decoder.decode(tampered)).isInstanceOf(JwtException.class);
  }
}
