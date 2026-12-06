package com.taskwell.common.dto;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class AuthResponseDtoTest {

  private Validator validator;

  @BeforeEach
  void setUp() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  @Test
  void recordHoldsAllFields() {
    var dto = new AuthResponseDTO("access-token-value");

    assertThat(dto.accessToken()).isEqualTo("access-token-value");
  }

  @Test
  void nullAccessTokenIsAllowed() {
    var dto = new AuthResponseDTO(null);

    assertThat(dto.accessToken()).isNull();
  }

  @Test
  void equalsAndHashCodeAreValueBased() {
    var a = new AuthResponseDTO("access-token-value");
    var b = new AuthResponseDTO("access-token-value");

    assertThat(a).isEqualTo(b);
    assertThat(a.hashCode()).isEqualTo(b.hashCode());
  }

  @Test
  void validResponseHasNoViolations() {
    var dto = new AuthResponseDTO("access-token-value");

    Set<ConstraintViolation<AuthResponseDTO>> violations = validator.validate(dto);

    assertThat(violations).isEmpty();
  }

  @Test
  void blankAccessTokenProducesViolation() {
    var dto = new AuthResponseDTO("   ");

    Set<ConstraintViolation<AuthResponseDTO>> violations = validator.validate(dto);

    assertThat(violations)
        .extracting(ConstraintViolation::getMessage)
        .contains("accessToken is required");
  }
}
