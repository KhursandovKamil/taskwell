package com.taskwell.common.dto;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class RegisterUserRequestDtoTest {

  private Validator validator;

  @BeforeEach
  void setUp() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  @Test
  void recordHoldsAllFields() {
    var dto = new RegisterUserRequestDTO("user@example.com", "password123", "John", "Doe", "ADMIN");

    assertThat(dto.email()).isEqualTo("user@example.com");
    assertThat(dto.password()).isEqualTo("password123");
    assertThat(dto.firstName()).isEqualTo("John");
    assertThat(dto.lastName()).isEqualTo("Doe");
    assertThat(dto.role()).isEqualTo("ADMIN");
  }

  @Test
  void nullFieldsAreAllowed() {
    var dto = new RegisterUserRequestDTO(null, null, null, null, null);

    assertThat(dto.email()).isNull();
    assertThat(dto.password()).isNull();
    assertThat(dto.firstName()).isNull();
    assertThat(dto.lastName()).isNull();
    assertThat(dto.role()).isNull();
  }

  @Test
  void equalsAndHashCodeAreValueBased() {
    var a = new RegisterUserRequestDTO("user@example.com", "password123", "John", "Doe", "USER");
    var b = new RegisterUserRequestDTO("user@example.com", "password123", "John", "Doe", "USER");

    assertThat(a).isEqualTo(b);
    assertThat(a.hashCode()).isEqualTo(b.hashCode());
  }

  @Test
  void validRegisterUserRequestHasNoViolations() {
    var dto = new RegisterUserRequestDTO("user@example.com", "password123", "John", "Doe", "USER");

    Set<ConstraintViolation<RegisterUserRequestDTO>> violations = validator.validate(dto);

    assertThat(violations).isEmpty();
  }

  @Test
  void nullRoleIsAllowedBecauseRoleIsOptional() {
    var dto = new RegisterUserRequestDTO("user@example.com", "password123", "John", "Doe", null);

    Set<ConstraintViolation<RegisterUserRequestDTO>> violations = validator.validate(dto);

    assertThat(violations).isEmpty();
  }

  @Test
  void blankRoleIsAllowedBecauseRoleIsOptional() {
    var dto = new RegisterUserRequestDTO("user@example.com", "password123", "John", "Doe", " ");

    Set<ConstraintViolation<RegisterUserRequestDTO>> violations = validator.validate(dto);

    assertThat(violations).isEmpty();
  }

  @Test
  void roleLongerThan20ProducesViolation() {
    var dto =
        new RegisterUserRequestDTO(
            "user@example.com", "password123", "John", "Doe", "a".repeat(21));

    Set<ConstraintViolation<RegisterUserRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("role must not exceed 20 characters");
  }

  @Test
  void nullEmailProducesViolation() {
    var dto = new RegisterUserRequestDTO(null, "password123", "John", "Doe", "USER");

    Set<ConstraintViolation<RegisterUserRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email is required");
  }

  @Test
  void blankPasswordProducesViolation() {
    var dto = new RegisterUserRequestDTO("user@example.com", "   ", "John", "Doe", "USER");

    Set<ConstraintViolation<RegisterUserRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("password is required");
  }
}
