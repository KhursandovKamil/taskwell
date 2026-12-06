package com.taskwell.authservice.service;

import com.taskwell.authservice.entity.RefreshToken;
import com.taskwell.authservice.repository.RefreshTokenRepository;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@Transactional
public class RefreshTokenService {

  private static final int TOKEN_BYTES = 32;

  private final RefreshTokenRepository repository;
  private final long refreshTokenTtlSeconds;
  private final SecureRandom secureRandom;
  private final MessageDigest messageDigest;

  public RefreshTokenService(
      RefreshTokenRepository repository,
      @Value("${auth.jwt.refresh-token-ttl-seconds:604800}") long refreshTokenTtlSeconds) {
    this.repository = repository;
    this.refreshTokenTtlSeconds = refreshTokenTtlSeconds;
    this.secureRandom = new SecureRandom();
    try {
      this.messageDigest = MessageDigest.getInstance("SHA-256");
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 MessageDigest is not available", e);
    }
  }

  public String issueRefreshToken(Long subjectId, String ipAddress, String userAgent) {
    String rawToken = generateRawToken();
    RefreshToken entity =
        new RefreshToken(
            subjectId,
            hashToken(rawToken),
            LocalDateTime.now().plusSeconds(refreshTokenTtlSeconds),
            LocalDateTime.now(),
            ipAddress,
            userAgent);
    repository.save(entity);
    log.info("issueRefreshToken subjectId={}", subjectId);
    return rawToken;
  }

  public RefreshToken validateRefreshToken(String rawToken) {
    String tokenHash = hashToken(rawToken);
    RefreshToken token =
        repository
            .findByTokenHash(tokenHash)
            .orElseThrow(() -> new RefreshTokenException("Refresh token not found"));

    if (token.isRevoked()) {
      log.warn("validateRefreshToken replay detected subjectId={}", token.getSubjectId());
      revokeAllRefreshTokens(token.getSubjectId());
      throw new RefreshTokenException(
          "Refresh token replay detected; all sessions revoked "
              + "for subject "
              + token.getSubjectId());
    }

    if (token.isExpired()) {
      throw new RefreshTokenException("Refresh token expired");
    }

    return token;
  }

  @Transactional
  public String rotateRefreshToken(String rawToken, String ipAddress, String userAgent) {
    RefreshToken token = validateRefreshToken(rawToken);
    token.revoke();
    repository.save(token);
    String newToken = issueRefreshToken(token.getSubjectId(), ipAddress, userAgent);
    log.info("rotateRefreshToken subjectId={}", token.getSubjectId());
    return newToken;
  }

  public void revokeRefreshToken(String rawToken) {
    repository
        .findByTokenHash(hashToken(rawToken))
        .ifPresent(token -> {
          token.revoke();
          repository.save(token);
        });
  }

  public void revokeAllRefreshTokens(Long subjectId) {
    repository.revokeActiveTokensBySubjectId(subjectId, LocalDateTime.now());
    log.info("revokeAllRefreshTokens subjectId={}", subjectId);
  }

  private String generateRawToken() {
    byte[] bytes = new byte[TOKEN_BYTES];
    secureRandom.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  private String hashToken(String rawToken) {
    return Base64.getEncoder().encodeToString(messageDigest.digest(rawToken.getBytes()));
  }
}
