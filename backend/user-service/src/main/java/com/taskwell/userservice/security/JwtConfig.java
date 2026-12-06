package com.taskwell.userservice.security;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

@Configuration
public class JwtConfig {

  @Bean
  public JwtDecoder jwtDecoder(
      @Value("${auth.jwt.public-key-location:classpath:keys/jwt-public.pem}")
          Resource publicKeyLocation)
      throws Exception {
    RSAPublicKey publicKey = loadPublicKey(publicKeyLocation);
    return NimbusJwtDecoder.withPublicKey(publicKey).build();
  }

  static RSAPublicKey loadPublicKey(Resource resource) throws Exception {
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
