package com.taskwell.notification.security;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

public final class JwtTestKeys {

  private JwtTestKeys() {}

  static File writePublicKeyPem(RSAPublicKey publicKey) throws IOException {
    File file = File.createTempFile("jwt-public-test", ".pem");
    file.deleteOnExit();
    Files.writeString(file.toPath(), encodePublicKeyPem(publicKey), StandardCharsets.UTF_8);
    return file;
  }

  public static File writePublicKeyPem() throws Exception {
    return writePublicKeyPem((RSAPublicKey) generateKeyPair().getPublic());
  }

  public static KeyPair generateKeyPair() throws Exception {
    KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
    generator.initialize(2048);
    return generator.generateKeyPair();
  }

  public static String signJwt(
      KeyPair keyPair, String subject, String accountId, String role, String type, long ttlSeconds)
      throws Exception {
    SignedJWT signedJWT =
        new SignedJWT(
            new JWSHeader(JWSAlgorithm.RS256),
            new JWTClaimsSet.Builder()
                .subject(subject)
                .issueTime(new Date())
                .expirationTime(new Date(System.currentTimeMillis() + ttlSeconds * 1000))
                .jwtID(UUID.randomUUID().toString())
                .claim("account_id", accountId)
                .claim("role", role)
                .claim("type", type)
                .build());
    signedJWT.sign(new RSASSASigner(keyPair.getPrivate()));
    return signedJWT.serialize();
  }

  private static String encodePublicKeyPem(RSAPublicKey publicKey) {
    String base64 = Base64.getEncoder().encodeToString(publicKey.getEncoded());
    StringBuilder pem = new StringBuilder();
    pem.append("-----BEGIN PUBLIC KEY-----\n");
    for (int i = 0; i < base64.length(); i += 64) {
      pem.append(base64, i, Math.min(i + 64, base64.length())).append('\n');
    }
    pem.append("-----END PUBLIC KEY-----\n");
    return pem.toString();
  }
}
