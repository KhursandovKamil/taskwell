package com.taskwell.common.dto;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class AuthRequestDtoTest {

  private Validator validator;

  @BeforeEach
  void setUp() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  @Test
  void recordHoldsAllFields() {
    var dto = new AuthRequestDTO("user@example.com", "password123");

    assertThat(dto.email()).isEqualTo("user@example.com");
    assertThat(dto.password()).isEqualTo("password123");
  }

  @Test
  void nullFieldsAreAllowed() {
    var dto = new AuthRequestDTO(null, null);

    assertThat(dto.email()).isNull();
    assertThat(dto.password()).isNull();
  }

  @Test
  void equalsAndHashCodeAreValueBased() {
    var a = new AuthRequestDTO("user@example.com", "password123");
    var b = new AuthRequestDTO("user@example.com", "password123");

    assertThat(a).isEqualTo(b);
    assertThat(a.hashCode()).isEqualTo(b.hashCode());
  }

  @Test
  void validRequestHasNoViolations() {
    var dto = new AuthRequestDTO("user@example.com", "password123");

    Set<ConstraintViolation<AuthRequestDTO>> violations = validator.validate(dto);

    assertThat(violations).isEmpty();
  }

  @Test
  void nullEmailProducesViolation() {
    var dto = new AuthRequestDTO(null, "password123");

    Set<ConstraintViolation<AuthRequestDTO>> violations = validator.validate(dto);

    assertThat(violations).hasSize(1);
    assertThat(violations.iterator().next().getPropertyPath().toString()).isEqualTo("email");
    assertThat(violations.iterator().next().getMessage()).isEqualTo("email is required");
  }

  @Test
  void blankEmailProducesViolation() {
    var dto = new AuthRequestDTO("   ", "password123");

    Set<ConstraintViolation<AuthRequestDTO>> violations = validator.validate(dto);

    assertThat(violations).hasSize(2);
    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .containsExactlyInAnyOrder("email is required", "email must be a valid email address");
  }

  @Test
  void invalidEmailProducesViolation() {
    var dto = new AuthRequestDTO("not-an-email", "password123");

    Set<ConstraintViolation<AuthRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email must be a valid email address");
  }

  @Test
  void emailLongerThan255ProducesViolation() {
    var dto = new AuthRequestDTO("a".repeat(256) + "@example.com", "password123");

    Set<ConstraintViolation<AuthRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email must not exceed 255 characters");
  }

  @Test
  void nullPasswordProducesViolation() {
    var dto = new AuthRequestDTO("user@example.com", null);

    Set<ConstraintViolation<AuthRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("password is required");
  }

  @Test
  void blankPasswordProducesViolation() {
    var dto = new AuthRequestDTO("user@example.com", " ");

    Set<ConstraintViolation<AuthRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("password is required");
  }

  @Test
  void passwordLongerThan255ProducesViolation() {
    var dto = new AuthRequestDTO("user@example.com", "a".repeat(256));

    Set<ConstraintViolation<AuthRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("password must not exceed 255 characters");
  }
}
