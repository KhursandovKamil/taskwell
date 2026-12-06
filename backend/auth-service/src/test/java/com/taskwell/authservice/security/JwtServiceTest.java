package com.taskwell.authservice.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;

@ExtendWith(MockitoExtension.class)
class JwtServiceTest {

  private static final long TTL_SECONDS = 900;

  @Mock private JwtEncoder jwtEncoder;
  private JwtService jwtService;

  @BeforeEach
  void setUp() {
    jwtService = new JwtService(jwtEncoder, TTL_SECONDS);
  }

  @Test
  void generateAccessTokenShouldEncodeExpectedClaimsAndTtl() {
    String subjectId = "123";
    String accountId = "account-1";
    String role = "OWNER";
    String type = "USER";
    String tokenValue = "encoded-token";

    Jwt jwt = mock(Jwt.class);
    when(jwt.getTokenValue()).thenReturn(tokenValue);
    when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(jwt);

    String result = jwtService.generateAccessToken(subjectId, accountId, role, type);

    assertThat(result).isEqualTo(tokenValue);

    ArgumentCaptor<JwtEncoderParameters> captor =
        ArgumentCaptor.forClass(JwtEncoderParameters.class);
    verify(jwtEncoder).encode(captor.capture());

    org.springframework.security.oauth2.jwt.JwtClaimsSet claims = captor.getValue().getClaims();
    assertThat(claims.getSubject()).isEqualTo(subjectId);
    assertThat((String) claims.getClaim("account_id")).isEqualTo(accountId);
    assertThat((String) claims.getClaim("role")).isEqualTo(role);
    assertThat((String) claims.getClaim("type")).isEqualTo(type);
    assertThat(claims.getId()).isNotNull();
    assertThat(claims.getIssuedAt()).isNotNull();
    assertThat(claims.getExpiresAt()).isNotNull();

    Instant iat = claims.getIssuedAt();
    Instant exp = claims.getExpiresAt();
    assertThat(exp.getEpochSecond() - iat.getEpochSecond()).isEqualTo(TTL_SECONDS);
    assertThat(exp.getEpochSecond() - iat.getEpochSecond()).isEqualTo(15 * 60);
  }

  @Test
  void generateAccessTokenShouldUseUniqueJtiEachCall() {
    when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(mock(Jwt.class));

    ArgumentCaptor<JwtEncoderParameters> captor =
        ArgumentCaptor.forClass(JwtEncoderParameters.class);
    jwtService.generateAccessToken("s1", "a1", "USER", "USER");
    jwtService.generateAccessToken("s1", "a1", "USER", "USER");
    verify(jwtEncoder, times(2)).encode(captor.capture());

    org.springframework.security.oauth2.jwt.JwtClaimsSet first =
        captor.getAllValues().get(0).getClaims();
    org.springframework.security.oauth2.jwt.JwtClaimsSet second =
        captor.getAllValues().get(1).getClaims();
    assertThat(first.getId()).isNotEqualTo(second.getId());
  }

  @Test
  void generateAccessTokenShouldFailWhenEncoderReturnsNull() {
    when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(null);

    assertThatThrownBy(() -> jwtService.generateAccessToken("s1", "a1", "USER", "USER"))
        .isInstanceOf(NullPointerException.class);
  }
}
