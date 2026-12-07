package com.taskwell.common.dto;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class SignupRequestDtoTest {

  private Validator validator;

  @BeforeEach
  void setUp() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  @Test
  void recordHoldsAllFields() {
    var dto = new SignupRequestDTO("user@example.com", "password123", "John", "Doe", "jdoe");

    assertThat(dto.email()).isEqualTo("user@example.com");
    assertThat(dto.password()).isEqualTo("password123");
    assertThat(dto.firstName()).isEqualTo("John");
    assertThat(dto.lastName()).isEqualTo("Doe");
    assertThat(dto.username()).isEqualTo("jdoe");
  }

  @Test
  void nullFieldsAreAllowed() {
    var dto = new SignupRequestDTO(null, null, null, null, null);

    assertThat(dto.email()).isNull();
    assertThat(dto.password()).isNull();
    assertThat(dto.firstName()).isNull();
    assertThat(dto.lastName()).isNull();
    assertThat(dto.username()).isNull();
  }

  @Test
  void equalsAndHashCodeAreValueBased() {
    var a = new SignupRequestDTO("user@example.com", "password123", "John", "Doe", "jdoe");
    var b = new SignupRequestDTO("user@example.com", "password123", "John", "Doe", "jdoe");

    assertThat(a).isEqualTo(b);
    assertThat(a.hashCode()).isEqualTo(b.hashCode());
  }

  @Test
  void validSignupRequestHasNoViolations() {
    var dto = new SignupRequestDTO("user@example.com", "password123", "John", "Doe", "jdoe");

    Set<ConstraintViolation<SignupRequestDTO>> violations = validator.validate(dto);

    assertThat(violations).isEmpty();
  }

  @Test
  void nullEmailProducesViolation() {
    var dto = new SignupRequestDTO(null, "password123", "John", "Doe", "jdoe");

    Set<ConstraintViolation<SignupRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email is required");
  }

  @Test
  void invalidEmailProducesViolation() {
    var dto = new SignupRequestDTO("not-an-email", "password123", "John", "Doe", "jdoe");

    Set<ConstraintViolation<SignupRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email must be a valid email address");
  }

  @Test
  void blankPasswordProducesViolation() {
    var dto = new SignupRequestDTO("user@example.com", " ", "John", "Doe", "jdoe");

    Set<ConstraintViolation<SignupRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("password is required");
  }

  @Test
  void blankFirstNameProducesViolation() {
    var dto = new SignupRequestDTO("user@example.com", "password123", " ", "Doe", "jdoe");

    Set<ConstraintViolation<SignupRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("firstName is required");
  }

  @Test
  void blankLastNameProducesViolation() {
    var dto = new SignupRequestDTO("user@example.com", "password123", "John", " ", "jdoe");

    Set<ConstraintViolation<SignupRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("lastName is required");
  }

  @Test
  void blankUsernameProducesViolation() {
    var dto = new SignupRequestDTO("user@example.com", "password123", "John", "Doe", " ");

    Set<ConstraintViolation<SignupRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("username is required");
  }

  @Test
  void usernameLongerThan255ProducesViolation() {
    var dto =
        new SignupRequestDTO("user@example.com", "password123", "John", "Doe", "a".repeat(256));

    Set<ConstraintViolation<SignupRequestDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("username must not exceed 255 characters");
  }
}
