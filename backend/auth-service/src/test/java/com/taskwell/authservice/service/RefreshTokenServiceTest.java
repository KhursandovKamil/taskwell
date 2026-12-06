package com.taskwell.authservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskwell.authservice.entity.RefreshToken;
import com.taskwell.authservice.repository.RefreshTokenRepository;
import java.time.LocalDateTime;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

  @Mock private RefreshTokenRepository repository;
  private RefreshTokenService service;

  @BeforeEach
  void setUp() throws Exception {
    service = new RefreshTokenService(repository, 604800L);
  }

  private static RefreshToken activeToken(Long subjectId) {
    RefreshToken token =
        new RefreshToken(
            subjectId,
            "stored-hash",
            LocalDateTime.now().plusDays(7),
            LocalDateTime.now(),
            "127.0.0.1",
            "test-agent");
    token.setId(1L);
    return token;
  }

  @Test
  void issueRefreshTokenShouldPersistHashedTokenAndReturnRawToken() {
    when(repository.save(any(RefreshToken.class)))
        .thenAnswer(invocation -> invocation.getArgument(0));

    String rawToken = service.issueRefreshToken(42L, "10.0.0.1", "browser");

    assertThat(rawToken).isNotBlank();
    ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
    verify(repository, times(1)).save(captor.capture());
    RefreshToken saved = captor.getValue();
    assertThat(saved.getSubjectId()).isEqualTo(42L);
    assertThat(saved.getTokenHash()).isNotEqualTo(rawToken);
    assertThat(saved.getTokenHash()).isNotBlank();
    assertThat(saved.isRevoked()).isFalse();
    assertThat(saved.getExpiresAt().isAfter(LocalDateTime.now())).isTrue();
    assertThat(saved.getCreatedAt()).isNotNull();
  }

  @Test
  void validateRefreshTokenShouldReturnActiveToken() {
    RefreshToken token = activeToken(7L);
    when(repository.findByTokenHash(anyString())).thenReturn(Optional.of(token));

    RefreshToken result = service.validateRefreshToken(rawTokenFor("stored-hash"));

    assertThat(result).isSameAs(token);
  }

  @Test
  void validateRefreshTokenShouldThrowWhenTokenUnknown() {
    when(repository.findByTokenHash(anyString())).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.validateRefreshToken("unknown-token"))
        .isInstanceOf(RefreshTokenException.class)
        .message()
        .contains("not found");
  }

  @Test
  void validateRefreshTokenShouldThrowWhenTokenRevoked() {
    RefreshToken token = activeToken(7L);
    token.revoke();
    when(repository.findByTokenHash(anyString())).thenReturn(Optional.of(token));

    assertThatThrownBy(() -> service.validateRefreshToken(rawTokenFor("stored-hash")))
        .isInstanceOf(RefreshTokenException.class)
        .message()
        .contains("replay detected");

    verify(repository).revokeActiveTokensBySubjectId(eq(7L), any(LocalDateTime.class));
  }

  @Test
  void validateRefreshTokenShouldThrowWhenTokenExpired() {
    RefreshToken token =
        new RefreshToken(
            7L,
            "stored-hash",
            LocalDateTime.now().minusMinutes(1),
            LocalDateTime.now().minusDays(1),
            "127.0.0.1",
            "test-agent");
    when(repository.findByTokenHash(anyString())).thenReturn(Optional.of(token));

    assertThatThrownBy(() -> service.validateRefreshToken(rawTokenFor("stored-hash")))
        .isInstanceOf(RefreshTokenException.class)
        .message()
        .contains("expired");
  }

  @Test
  void rotateRefreshTokenShouldRevokeOldAndIssueNew() {
    RefreshToken token = activeToken(7L);
    when(repository.findByTokenHash(anyString())).thenReturn(Optional.of(token));
    when(repository.save(any(RefreshToken.class)))
        .thenAnswer(invocation -> invocation.getArgument(0));

    String rotated = service.rotateRefreshToken(rawTokenFor("stored-hash"), "10.0.0.1", "browser");

    assertThat(token.isRevoked()).isTrue();
    assertThat(rotated).isNotEqualTo(rawTokenFor("stored-hash"));
    assertThat(rotated).isNotBlank();
    verify(repository, times(2)).save(any(RefreshToken.class));
  }

  @Test
  void revokeRefreshTokenShouldRevokeActiveToken() {
    RefreshToken token = activeToken(7L);
    when(repository.findByTokenHash(anyString())).thenReturn(Optional.of(token));

    service.revokeRefreshToken(rawTokenFor("stored-hash"));

    assertThat(token.isRevoked()).isTrue();
    verify(repository).save(token);
  }

  @Test
  void revokeRefreshTokenShouldIgnoreUnknownToken() {
    when(repository.findByTokenHash(anyString())).thenReturn(Optional.empty());

    service.revokeRefreshToken("unknown-token");

    verify(repository, never()).save(any());
  }

  @Test
  void revokeAllRefreshTokensShouldRevokeActiveTokensOnly() {
    service.revokeAllRefreshTokens(7L);

    verify(repository).revokeActiveTokensBySubjectId(eq(7L), any(LocalDateTime.class));
  }

  private static String rawTokenFor(String storedHash) {
    return "raw-" + storedHash;
  }
}
