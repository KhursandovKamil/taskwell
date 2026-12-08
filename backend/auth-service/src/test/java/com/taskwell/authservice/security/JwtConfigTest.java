package com.taskwell.authservice.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.crypto.RSASSAVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.taskwell.authservice.test.TestKeyMaterial;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.io.FileSystemResource;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;

class JwtConfigTest {

  @Test
  void jwtConfigShouldExposeJwtEncoderBeanThatSignsRs256Tokens() throws Exception {
    KeyPair keyPair = generateRsaKeyPair();
    File privateKeyFile = writePem("PRIVATE KEY", encodeDer(keyPair.getPrivate().getEncoded()));
    File publicKeyFile = writePem("PUBLIC KEY", encodeDer(keyPair.getPublic().getEncoded()));

    ApplicationContextRunner runner =
        new ApplicationContextRunner()
            .withUserConfiguration(JwtConfig.class)
            .withPropertyValues(
                "auth.jwt.private-key-location=file:" + privateKeyFile.getAbsolutePath(),
                "auth.jwt.public-key-location=file:" + publicKeyFile.getAbsolutePath());

    runner.run(context -> {
      JwtEncoder encoder = context.getBean(JwtEncoder.class);
      assertThat(encoder).isNotNull();

      Instant now = Instant.now();
      JwtClaimsSet claims =
          JwtClaimsSet.builder()
              .subject("user-1")
              .claim("account_id", "account-1")
              .claim("role", "OWNER")
              .claim("type", "USER")
              .issuedAt(now)
              .expiresAt(now.plusSeconds(900))
              .id("jti-1")
              .build();

      String token = encoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
      assertThat(token).isNotBlank();

      SignedJWT parsed = SignedJWT.parse(token);
      assertThat(parsed.verify(new RSASSAVerifier((RSAPublicKey) keyPair.getPublic()))).isTrue();
      assertThat(parsed.getHeader().getAlgorithm()).isEqualTo(JWSAlgorithm.RS256);
      JWTClaimsSet jwtClaims = parsed.getJWTClaimsSet();
      assertThat(jwtClaims.getSubject()).isEqualTo("user-1");
      assertThat(jwtClaims.getStringClaim("account_id")).isEqualTo("account-1");
      assertThat(jwtClaims.getStringClaim("role")).isEqualTo("OWNER");
      assertThat(jwtClaims.getStringClaim("type")).isEqualTo("USER");
      assertThat(jwtClaims.getJWTID()).isEqualTo("jti-1");
      assertThat(jwtClaims.getIssueTime().toInstant().getEpochSecond())
          .isEqualTo(now.getEpochSecond());
      assertThat(jwtClaims.getExpirationTime().toInstant().getEpochSecond())
          .isEqualTo(now.plusSeconds(900).getEpochSecond());
    });
  }

  @Test
  void loadPrivateKeyAndLoadPublicKeyShouldReadPemFiles() throws Exception {
    KeyPair keyPair = generateRsaKeyPair();
    File privateKeyFile = writePem("PRIVATE KEY", encodeDer(keyPair.getPrivate().getEncoded()));
    File publicKeyFile = writePem("PUBLIC KEY", encodeDer(keyPair.getPublic().getEncoded()));

    RSAPrivateKey loadedPrivate = JwtConfig.loadPrivateKey(new FileSystemResource(privateKeyFile));
    RSAPublicKey loadedPublic = JwtConfig.loadPublicKey(new FileSystemResource(publicKeyFile));

    assertThat(loadedPrivate.getEncoded()).isEqualTo(keyPair.getPrivate().getEncoded());
    assertThat(loadedPublic.getEncoded()).isEqualTo(keyPair.getPublic().getEncoded());

    SignedJWT signedJWT =
        new SignedJWT(
            new JWSHeader(JWSAlgorithm.RS256), new JWTClaimsSet.Builder().subject("s").build());
    signedJWT.sign(new RSASSASigner(loadedPrivate));
    assertThat(signedJWT.verify(new RSASSAVerifier(loadedPublic))).isTrue();
  }

  @Test
  void loadPrivateKeyShouldThrowForInvalidPem() throws Exception {
    File invalidFile = writePem("PRIVATE KEY", "not-valid-base64!!");

    assertThatThrownBy(() -> JwtConfig.loadPrivateKey(new FileSystemResource(invalidFile)))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void jwtEncoderShouldLoadPrivateKeyFromDefaultFileLocationWhenNotOverridden() throws Exception {
    KeyPair keyPair = TestKeyMaterial.generateRsaKeyPair();
    File defaultPrivateKeyFile = new File("/tmp/taskwell/auth/jwt-private.pem");
    File publicKeyFile = File.createTempFile("jwt-public", ".pem");
    TestKeyMaterial.writePem(
        defaultPrivateKeyFile, "PRIVATE KEY", keyPair.getPrivate().getEncoded());
    TestKeyMaterial.writePem(publicKeyFile, "PUBLIC KEY", keyPair.getPublic().getEncoded());

    ApplicationContextRunner runner =
        new ApplicationContextRunner()
            .withUserConfiguration(JwtConfig.class)
            .withPropertyValues(
                "auth.jwt.public-key-location=file:" + publicKeyFile.getAbsolutePath());

    runner.run(context -> {
      JwtEncoder encoder = context.getBean(JwtEncoder.class);
      assertThat(encoder).isNotNull();

      Instant now = Instant.now();
      JwtClaimsSet claims =
          JwtClaimsSet.builder()
              .subject("user-1")
              .claim("account_id", "account-1")
              .claim("role", "OWNER")
              .claim("type", "USER")
              .issuedAt(now)
              .expiresAt(now.plusSeconds(900))
              .id("jti-1")
              .build();

      String token = encoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
      assertThat(token).isNotBlank();

      SignedJWT parsed = SignedJWT.parse(token);
      assertThat(parsed.verify(new RSASSAVerifier((RSAPublicKey) keyPair.getPublic()))).isTrue();
      assertThat(parsed.getHeader().getAlgorithm()).isEqualTo(JWSAlgorithm.RS256);
      JWTClaimsSet jwtClaims = parsed.getJWTClaimsSet();
      assertThat(jwtClaims.getSubject()).isEqualTo("user-1");
      assertThat(jwtClaims.getStringClaim("account_id")).isEqualTo("account-1");
      assertThat(jwtClaims.getStringClaim("role")).isEqualTo("OWNER");
      assertThat(jwtClaims.getStringClaim("type")).isEqualTo("USER");
      assertThat(jwtClaims.getJWTID()).isEqualTo("jti-1");
    });
  }

  private static KeyPair generateRsaKeyPair() throws Exception {
    KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
    generator.initialize(2048);
    return generator.generateKeyPair();
  }

  private static String encodeDer(byte[] der) {
    return Base64.getEncoder().encodeToString(der);
  }

  private static File writePem(String label, String base64Der) throws Exception {
    File file = File.createTempFile("jwt-key", ".pem");
    StringBuilder pem = new StringBuilder();
    pem.append("-----BEGIN ").append(label).append("-----\n");
    for (int i = 0; i < base64Der.length(); i += 64) {
      pem.append(base64Der, i, Math.min(i + 64, base64Der.length())).append('\n');
    }
    pem.append("-----END ").append(label).append("-----\n");
    java.nio.file.Files.writeString(file.toPath(), pem.toString(), StandardCharsets.UTF_8);
    return file;
  }
}
