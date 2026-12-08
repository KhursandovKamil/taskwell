package com.taskwell.notification.security;

import java.io.File;
import java.security.KeyPair;
import java.security.interfaces.RSAPublicKey;
import java.util.Map;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.MutablePropertySources;

public class JwtTestContextInitializer
    implements ApplicationContextInitializer<ConfigurableApplicationContext> {

  private static KeyPair testKeyPair;

  @Override
  public void initialize(ConfigurableApplicationContext applicationContext) {
    try {
      testKeyPair = JwtTestKeys.generateKeyPair();
      File publicKeyFile = JwtTestKeys.writePublicKeyPem((RSAPublicKey) testKeyPair.getPublic());
      ConfigurableEnvironment environment = applicationContext.getEnvironment();
      MutablePropertySources propertySources = environment.getPropertySources();
      propertySources.addFirst(
          new MapPropertySource(
              "jwtTestKeys",
              Map.of("auth.jwt.public-key-location", "file:" + publicKeyFile.getAbsolutePath())));
    } catch (Exception e) {
      throw new IllegalStateException("Unable to write test JWT public key", e);
    }
  }

  public static KeyPair getTestKeyPair() {
    return testKeyPair;
  }
}
