package com.taskwell.common.dto;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class EmailUsernameRequestTest {

  private Validator validator;

  @BeforeEach
  void setUp() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  @Test
  void recordHoldsAllFields() {
    var dto = new EmailUsernameRequest("user@example.com", "jdoe");

    assertThat(dto.email()).isEqualTo("user@example.com");
    assertThat(dto.username()).isEqualTo("jdoe");
  }

  @Test
  void nullFieldsAreAllowed() {
    var dto = new EmailUsernameRequest(null, null);

    assertThat(dto.email()).isNull();
    assertThat(dto.username()).isNull();
  }

  @Test
  void equalsAndHashCodeAreValueBased() {
    var a = new EmailUsernameRequest("user@example.com", "jdoe");
    var b = new EmailUsernameRequest("user@example.com", "jdoe");

    assertThat(a).isEqualTo(b);
    assertThat(a.hashCode()).isEqualTo(b.hashCode());
  }

  @Test
  void validEmailUsernameRequestHasNoViolations() {
    var dto = new EmailUsernameRequest("user@example.com", "jdoe");

    Set<ConstraintViolation<EmailUsernameRequest>> violations = validator.validate(dto);

    assertThat(violations).isEmpty();
  }

  @Test
  void nullEmailProducesViolation() {
    var dto = new EmailUsernameRequest(null, "jdoe");

    Set<ConstraintViolation<EmailUsernameRequest>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email is required");
  }

  @Test
  void invalidEmailProducesViolation() {
    var dto = new EmailUsernameRequest("not-an-email", "jdoe");

    Set<ConstraintViolation<EmailUsernameRequest>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("email must be a valid email address");
  }

  @Test
  void blankUsernameProducesViolation() {
    var dto = new EmailUsernameRequest("user@example.com", " ");

    Set<ConstraintViolation<EmailUsernameRequest>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("username is required");
  }
}
