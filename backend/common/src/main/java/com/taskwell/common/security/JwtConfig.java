package com.taskwell.common.security;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import org.springframework.core.io.Resource;

public class JwtConfig {

  public static RSAPublicKey loadPublicKey(Resource resource) throws Exception {
    byte[] der = readDer(resource);
    X509EncodedKeySpec spec = new X509EncodedKeySpec(der);
    return (RSAPublicKey) KeyFactory.getInstance("RSA").generatePublic(spec);
  }

  private static byte[] readDer(Resource resource) throws IOException {
    StringBuilder pem = new StringBuilder();
    try (InputStream input = resource.getInputStream()) {
      String content = new String(input.readAllBytes(), StandardCharsets.UTF_8);
      for (String line : content.split("\\r?\\n")) {
        if (!line.contains("-----")) {
          pem.append(line.trim());
        }
      }
    }
    return Base64.getDecoder().decode(pem.toString());
  }
}
