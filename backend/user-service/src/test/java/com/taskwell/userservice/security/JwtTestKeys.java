package com.taskwell.userservice.security;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.util.Base64;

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
