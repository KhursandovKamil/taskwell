package com.taskwell.authservice.test;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.util.Base64;

public final class TestKeyMaterial {

  private TestKeyMaterial() {}

  public static KeyPair generateRsaKeyPair() throws Exception {
    KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
    generator.initialize(2048);
    return generator.generateKeyPair();
  }

  public static void writePem(File file, String label, byte[] der) throws Exception {
    StringBuilder pem = new StringBuilder();
    pem.append("-----BEGIN ").append(label).append("-----\n");
    String encoded = Base64.getEncoder().encodeToString(der);
    for (int i = 0; i < encoded.length(); i += 64) {
      pem.append(encoded, i, Math.min(i + 64, encoded.length())).append('\n');
    }
    pem.append("-----END ").append(label).append("-----\n");
    File parent = file.getParentFile();
    if (parent != null) {
      Files.createDirectories(parent.toPath());
    }
    Files.writeString(file.toPath(), pem.toString(), StandardCharsets.UTF_8);
  }

  public static void writeKeyPair(File privateKeyFile, File publicKeyFile, KeyPair keyPair)
      throws Exception {
    writePem(privateKeyFile, "PRIVATE KEY", keyPair.getPrivate().getEncoded());
    writePem(publicKeyFile, "PUBLIC KEY", keyPair.getPublic().getEncoded());
  }

  public static RSAPublicKey publicKey(KeyPair keyPair) {
    return (RSAPublicKey) keyPair.getPublic();
  }

  public static RSAPrivateKey privateKey(KeyPair keyPair) {
    return (RSAPrivateKey) keyPair.getPrivate();
  }
}
