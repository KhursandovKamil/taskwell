package com.taskwell.userservice.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.crypto.RSASSAVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.KeyPair;
import java.security.interfaces.RSAPublicKey;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.FileSystemResource;

class JwtConfigTest {

  @Test
  void loadPublicKeyShouldLoadRsaPublicKeyFromNonClasspathFile() throws Exception {
    RSAPublicKey original = (RSAPublicKey) JwtTestKeys.generateKeyPair().getPublic();
    File publicKeyFile = JwtTestKeys.writePublicKeyPem(original);

    RSAPublicKey loaded = JwtConfig.loadPublicKey(new FileSystemResource(publicKeyFile));

    assertThat(loaded).isNotNull();
    assertThat(loaded.getAlgorithm()).isEqualTo("RSA");
    assertThat(loaded.getEncoded()).isEqualTo(original.getEncoded());
  }

  @Test
  void runtimeLoadedPublicKeyShouldVerifyRs256Token() throws Exception {
    KeyPair keyPair = JwtTestKeys.generateKeyPair();
    File publicKeyFile = JwtTestKeys.writePublicKeyPem((RSAPublicKey) keyPair.getPublic());

    RSAPublicKey loadedPublicKey = JwtConfig.loadPublicKey(new FileSystemResource(publicKeyFile));

    SignedJWT signedJWT =
        new SignedJWT(
            new JWSHeader(JWSAlgorithm.RS256),
            new JWTClaimsSet.Builder().subject("subject-1").build());
    signedJWT.sign(new RSASSASigner(keyPair.getPrivate()));

    assertThat(signedJWT.verify(new RSASSAVerifier(loadedPublicKey))).isTrue();
    assertThat(signedJWT.getHeader().getAlgorithm()).isEqualTo(JWSAlgorithm.RS256);
  }

  @Test
  void loadPublicKeyShouldFailForInvalidPem() throws Exception {
    File invalidFile = File.createTempFile("jwt-invalid", ".pem");
    invalidFile.deleteOnExit();
    Files.writeString(invalidFile.toPath(), "not-valid-base64!!", StandardCharsets.UTF_8);

    assertThatThrownBy(() -> JwtConfig.loadPublicKey(new FileSystemResource(invalidFile)))
        .isInstanceOf(IllegalArgumentException.class);
  }
}
