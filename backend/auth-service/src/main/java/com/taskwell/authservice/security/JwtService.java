package com.taskwell.authservice.security;

import java.time.Instant;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class JwtService {

  private final JwtEncoder jwtEncoder;
  private final long accessTokenTtlSeconds;

  public JwtService(
      JwtEncoder jwtEncoder,
      @Value("${auth.jwt.access-token-ttl-seconds:900}") long accessTokenTtlSeconds) {
    this.jwtEncoder = jwtEncoder;
    this.accessTokenTtlSeconds = accessTokenTtlSeconds;
  }

  public String generateAccessToken(String subjectId, String accountId, String role, String type) {
    Instant now = Instant.now();
    Instant expiry = now.plusSeconds(accessTokenTtlSeconds);

    JwtClaimsSet claims =
        JwtClaimsSet.builder()
            .subject(subjectId)
            .claim("account_id", accountId)
            .claim("role", role)
            .claim("type", type)
            .issuedAt(now)
            .expiresAt(expiry)
            .id(UUID.randomUUID().toString())
            .build();

    log.info(
        "generateAccessToken subjectId={} accountId={} role={} type={} ttlSeconds={}",
        subjectId,
        accountId,
        role,
        type,
        accessTokenTtlSeconds);

    return jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
  }
}
