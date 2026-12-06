package com.taskwell.authservice.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Validates the Bearer JWT on every private request, extracts claims, and stores them in {@link
 * AccountContext}. The context is cleared in a finally block to avoid thread-local leaks.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

  private final JwtDecoder jwtDecoder;
  private final JwtService jwtService;

  public JwtAuthenticationFilter(JwtDecoder jwtDecoder, JwtService jwtService) {
    this.jwtDecoder = jwtDecoder;
    this.jwtService = jwtService;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    try {
      String authHeader = request.getHeader("Authorization");
      if (authHeader != null && authHeader.startsWith("Bearer ")) {
        String token = authHeader.substring(7);
        try {
          Jwt jwt = jwtDecoder.decode(token);
          AccountContext.set(
              (String) jwt.getClaims().get("account_id"),
              jwt.getSubject(),
              (String) jwt.getClaims().get("role"),
              (String) jwt.getClaims().get("type"));
        } catch (JwtException e) {
          // Invalid token — treat as unauthenticated; downstream security handles rejection
          response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid or expired token");
          return;
        }
      }
      filterChain.doFilter(request, response);
    } finally {
      AccountContext.clear();
    }
  }
}
