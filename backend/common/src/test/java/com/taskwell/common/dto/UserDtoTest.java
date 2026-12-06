package com.taskwell.common.dto;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class UserDtoTest {

  private Validator validator;

  @BeforeEach
  void setUp() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  @Test
  void recordHoldsAllFields() {
    var dto = new UserDTO(42L, "user@example.com", "John", "Doe", "USER", true, false, false);

    assertThat(dto.id()).isEqualTo(42L);
    assertThat(dto.email()).isEqualTo("user@example.com");
    assertThat(dto.firstName()).isEqualTo("John");
    assertThat(dto.lastName()).isEqualTo("Doe");
    assertThat(dto.role()).isEqualTo("USER");
    assertThat(dto.isVerified()).isTrue();
    assertThat(dto.isHidden()).isFalse();
    assertThat(dto.isDeleted()).isFalse();
  }

  @Test
  void nullFieldsAreAllowed() {
    var dto = new UserDTO(null, null, null, null, null, null, null, null);

    assertThat(dto.id()).isNull();
    assertThat(dto.email()).isNull();
    assertThat(dto.firstName()).isNull();
    assertThat(dto.lastName()).isNull();
    assertThat(dto.role()).isNull();
    assertThat(dto.isVerified()).isNull();
    assertThat(dto.isHidden()).isNull();
    assertThat(dto.isDeleted()).isNull();
  }

  @Test
  void equalsAndHashCodeAreValueBased() {
    var a = new UserDTO(1L, "a@b.com", "A", "B", "USER", true, false, false);
    var b = new UserDTO(1L, "a@b.com", "A", "B", "USER", true, false, false);

    assertThat(a).isEqualTo(b);
    assertThat(a.hashCode()).isEqualTo(b.hashCode());
  }

  @Test
  void validUserDtoHasNoViolations() {
    var dto = new UserDTO(1L, "user@example.com", "John", "Doe", "USER", true, false, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations).isEmpty();
  }

  @Test
  void nullIdProducesViolation() {
    var dto = new UserDTO(null, "user@example.com", "John", "Doe", "USER", true, false, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations).extracting(ConstraintViolation::getMessage).contains("id is required");
  }

  @Test
  void blankEmailProducesViolation() {
    var dto = new UserDTO(1L, "   ", "John", "Doe", "USER", true, false, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email is required");
  }

  @Test
  void invalidEmailProducesViolation() {
    var dto = new UserDTO(1L, "not-an-email", "John", "Doe", "USER", true, false, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email must be a valid email address");
  }

  @Test
  void blankFirstNameProducesViolation() {
    var dto = new UserDTO(1L, "user@example.com", " ", "Doe", "USER", true, false, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("firstName is required");
  }

  @Test
  void firstNameLongerThan100ProducesViolation() {
    var dto =
        new UserDTO(1L, "user@example.com", "a".repeat(101), "Doe", "USER", true, false, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("firstName must not exceed 100 characters");
  }

  @Test
  void blankRoleProducesViolation() {
    var dto = new UserDTO(1L, "user@example.com", "John", "Doe", "   ", true, false, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations).extracting(ConstraintViolation::getMessage).contains("role is required");
  }

  @Test
  void roleLongerThan20ProducesViolation() {
    var dto =
        new UserDTO(1L, "user@example.com", "John", "Doe", "a".repeat(21), true, false, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("role must not exceed 20 characters");
  }

  @Test
  void nullIsVerifiedProducesViolation() {
    var dto = new UserDTO(1L, "user@example.com", "John", "Doe", "USER", null, false, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("isVerified is required");
  }

  @Test
  void nullIsHiddenProducesViolation() {
    var dto = new UserDTO(1L, "user@example.com", "John", "Doe", "USER", true, null, false);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("isHidden is required");
  }

  @Test
  void nullIsDeletedProducesViolation() {
    var dto = new UserDTO(1L, "user@example.com", "John", "Doe", "USER", true, false, null);

    Set<ConstraintViolation<UserDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("isDeleted is required");
  }
}
