package com.taskwell.authservice.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class PasswordService {

  private final PasswordEncoder passwordEncoder;

  public PasswordService(PasswordEncoder passwordEncoder) {
    this.passwordEncoder = passwordEncoder;
  }

  public String hashPassword(String rawPassword) {
    if (rawPassword == null) {
      throw new IllegalArgumentException("rawPassword must not be null");
    }
    String encoded = passwordEncoder.encode(rawPassword);
    log.info("hashPassword encodedLength={}", encoded.length());
    return encoded;
  }

  public boolean verifyPassword(String rawPassword, String encodedPassword) {
    if (rawPassword == null || encodedPassword == null) {
      log.warn("verifyPassword called with null argument");
      return false;
    }
    boolean matches = passwordEncoder.matches(rawPassword, encodedPassword);
    log.info("verifyPassword matches={}", matches);
    return matches;
  }
}
