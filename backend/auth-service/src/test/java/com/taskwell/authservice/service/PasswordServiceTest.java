package com.taskwell.authservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

class PasswordServiceTest {

  private PasswordEncoder passwordEncoder;
  private PasswordService passwordService;

  @BeforeEach
  void setUp() {
    passwordEncoder = mock(PasswordEncoder.class);
    passwordService = new PasswordService(passwordEncoder);
  }

  @Test
  void hashPasswordShouldEncodeRawPasswordAndReturnEncoded() {
    when(passwordEncoder.encode("secret")).thenReturn("encoded-secret");

    String result = passwordService.hashPassword("secret");

    assertThat(result).isEqualTo("encoded-secret");
    verify(passwordEncoder).encode("secret");
  }

  @Test
  void hashPasswordShouldThrowWhenRawPasswordIsNull() {
    assertThatThrownBy(() -> passwordService.hashPassword(null))
        .isInstanceOf(IllegalArgumentException.class)
        .message()
        .contains("rawPassword");
    verify(passwordEncoder, never()).encode(null);
  }

  @Test
  void verifyPasswordShouldReturnTrueWhenPasswordMatches() {
    when(passwordEncoder.matches("secret", "encoded-secret")).thenReturn(true);

    assertThat(passwordService.verifyPassword("secret", "encoded-secret")).isTrue();
    verify(passwordEncoder).matches("secret", "encoded-secret");
  }

  @Test
  void verifyPasswordShouldReturnFalseWhenPasswordDoesNotMatch() {
    when(passwordEncoder.matches("secret", "encoded-secret")).thenReturn(false);

    assertThat(passwordService.verifyPassword("secret", "encoded-secret")).isFalse();
  }

  @Test
  void verifyPasswordShouldReturnFalseWhenRawPasswordIsNull() {
    assertThat(passwordService.verifyPassword(null, "encoded-secret")).isFalse();
    verify(passwordEncoder, never()).matches(any(), any());
  }

  @Test
  void verifyPasswordShouldReturnFalseWhenEncodedPasswordIsNull() {
    assertThat(passwordService.verifyPassword("secret", null)).isFalse();
    verify(passwordEncoder, never()).matches(any(), any());
  }

  @Test
  void verifyPasswordShouldReturnFalseWhenBothAreNull() {
    assertThat(passwordService.verifyPassword(null, null)).isFalse();
    verify(passwordEncoder, never()).matches(any(), any());
  }
}
