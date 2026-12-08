package com.taskwell.notification.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;

class JwtAuthenticationFilterTest {

  @Test
  void validTokenShouldPopulateAccountContextAndClearIt() throws Exception {
    JwtDecoder jwtDecoder = mock(JwtDecoder.class);
    HttpServletRequest request = mock(HttpServletRequest.class);
    HttpServletResponse response = mock(HttpServletResponse.class);
    FilterChain filterChain = mock(FilterChain.class);
    Jwt jwt = mock(Jwt.class);

    when(request.getHeader("Authorization")).thenReturn("Bearer token");
    when(jwtDecoder.decode("token")).thenReturn(jwt);
    when(jwt.getClaims())
        .thenReturn(Map.of("account_id", "account-1", "role", "OWNER", "type", "USER"));
    when(jwt.getSubject()).thenReturn("subject-1");
    doAnswer(
            invocation -> {
              assertThat(AccountContext.getAccountIdOrNull()).isEqualTo("account-1");
              assertThat(AccountContext.getSubjectIdOrNull()).isEqualTo("subject-1");
              assertThat(AccountContext.getRoleOrNull()).isEqualTo("OWNER");
              assertThat(AccountContext.getTypeOrNull()).isEqualTo("USER");
              return null;
            })
        .when(filterChain)
        .doFilter(request, response);

    new JwtAuthenticationFilter(jwtDecoder).doFilter(request, response, filterChain);

    verify(filterChain).doFilter(request, response);
    assertThat(AccountContext.isAuthenticated()).isFalse();
    assertThat(AccountContext.getAccountIdOrNull()).isNull();
  }

  @Test
  void invalidTokenShouldReturnUnauthorizedAndNotCallFilterChain() throws Exception {
    JwtDecoder jwtDecoder = mock(JwtDecoder.class);
    HttpServletRequest request = mock(HttpServletRequest.class);
    HttpServletResponse response = mock(HttpServletResponse.class);
    FilterChain filterChain = mock(FilterChain.class);

    when(request.getHeader("Authorization")).thenReturn("Bearer invalid");
    doThrow(new JwtException("invalid")).when(jwtDecoder).decode(anyString());

    new JwtAuthenticationFilter(jwtDecoder).doFilter(request, response, filterChain);

    verify(response).sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid or expired token");
    verify(filterChain, never()).doFilter(request, response);
    assertThat(AccountContext.isAuthenticated()).isFalse();
  }

  @Test
  void expiredTokenShouldReturnUnauthorized() throws Exception {
    JwtDecoder jwtDecoder = mock(JwtDecoder.class);
    HttpServletRequest request = mock(HttpServletRequest.class);
    HttpServletResponse response = mock(HttpServletResponse.class);
    FilterChain filterChain = mock(FilterChain.class);

    when(request.getHeader("Authorization")).thenReturn("Bearer expired");
    doThrow(new JwtException("expired")).when(jwtDecoder).decode(anyString());

    new JwtAuthenticationFilter(jwtDecoder).doFilter(request, response, filterChain);

    verify(response).sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid or expired token");
    verify(filterChain, never()).doFilter(request, response);
  }

  @Test
  void missingAuthorizationHeaderShouldCallFilterChainWithoutPopulatingContext() throws Exception {
    JwtDecoder jwtDecoder = mock(JwtDecoder.class);
    HttpServletRequest request = mock(HttpServletRequest.class);
    HttpServletResponse response = mock(HttpServletResponse.class);
    FilterChain filterChain = mock(FilterChain.class);

    when(request.getHeader("Authorization")).thenReturn(null);

    new JwtAuthenticationFilter(jwtDecoder).doFilter(request, response, filterChain);

    verify(filterChain).doFilter(request, response);
    verify(jwtDecoder, never()).decode(anyString());
    assertThat(AccountContext.isAuthenticated()).isFalse();
  }
}
