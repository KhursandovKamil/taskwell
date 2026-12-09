package com.taskwell.common.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

class SecurityConfigTest {

  private final SecurityConfig securityConfig = new SecurityConfig();

  private Jwt jwtWithClaims(String claimName, Object claimValue) {
    return Jwt.withTokenValue("token")
        .header("alg", "RS256")
        .subject("subject-1")
        .claim(claimName, claimValue)
        .issuedAt(Instant.now())
        .expiresAt(Instant.now().plusSeconds(60))
        .build();
  }

  private List<String> roleAuthorities(Jwt jwt) {
    return securityConfig.jwtAuthenticationConverter().convert(jwt).getAuthorities().stream()
        .map(GrantedAuthority::getAuthority)
        .filter(authority -> authority.startsWith("ROLE_"))
        .toList();
  }

  @Test
  void converterShouldPrefixRoleClaimWithRole() {
    assertThat(roleAuthorities(jwtWithClaims("role", "OWNER"))).containsExactly("ROLE_OWNER");
  }

  @Test
  void converterShouldGrantNoRoleAuthorityWhenRoleClaimIsMissing() {
    assertThat(roleAuthorities(jwtWithClaims("type", "USER"))).isEmpty();
  }

  @Test
  void jwtAuthenticationFilterBeanShouldBeBuiltFromDecoder() {
    assertThat(securityConfig.jwtAuthenticationFilter(token -> null)).isNotNull();
  }
}
