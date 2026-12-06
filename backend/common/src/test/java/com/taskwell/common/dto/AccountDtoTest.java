package com.taskwell.common.dto;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class AccountDtoTest {

  private Validator validator;

  @BeforeEach
  void setUp() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  @Test
  void recordHoldsAllFields() {
    var dto = new AccountDTO(7L, "owner@example.com", "Jane", "Owner", true);

    assertThat(dto.id()).isEqualTo(7L);
    assertThat(dto.email()).isEqualTo("owner@example.com");
    assertThat(dto.firstName()).isEqualTo("Jane");
    assertThat(dto.lastName()).isEqualTo("Owner");
    assertThat(dto.isVerified()).isTrue();
  }

  @Test
  void nullFieldsAreAllowed() {
    var dto = new AccountDTO(null, null, null, null, null);

    assertThat(dto.id()).isNull();
    assertThat(dto.email()).isNull();
    assertThat(dto.firstName()).isNull();
    assertThat(dto.lastName()).isNull();
    assertThat(dto.isVerified()).isNull();
  }

  @Test
  void equalsAndHashCodeAreValueBased() {
    var a = new AccountDTO(1L, "a@b.com", "A", "B", true);
    var b = new AccountDTO(1L, "a@b.com", "A", "B", true);

    assertThat(a).isEqualTo(b);
    assertThat(a.hashCode()).isEqualTo(b.hashCode());
  }

  @Test
  void validAccountDtoHasNoViolations() {
    var dto = new AccountDTO(1L, "owner@example.com", "Jane", "Owner", true);

    Set<ConstraintViolation<AccountDTO>> violations = validator.validate(dto);

    assertThat(violations).isEmpty();
  }

  @Test
  void blankEmailProducesViolation() {
    var dto = new AccountDTO(1L, "   ", "Jane", "Owner", true);

    Set<ConstraintViolation<AccountDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email is required");
  }

  @Test
  void emailLongerThan255ProducesViolation() {
    var dto = new AccountDTO(1L, "a".repeat(250) + "@example.com", "Jane", "Owner", true);

    Set<ConstraintViolation<AccountDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email must not exceed 255 characters");
  }

  @Test
  void nullIsVerifiedProducesViolation() {
    var dto = new AccountDTO(1L, "owner@example.com", "Jane", "Owner", null);

    Set<ConstraintViolation<AccountDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("isVerified is required");
  }
}
