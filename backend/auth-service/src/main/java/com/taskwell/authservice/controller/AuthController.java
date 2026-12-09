package com.taskwell.authservice.controller;

import com.taskwell.authservice.dto.ForgotPasswordRequest;
import com.taskwell.authservice.dto.SignupResponse;
import com.taskwell.authservice.service.AuthService;
import com.taskwell.common.dto.AuthRequestDTO;
import com.taskwell.common.dto.AuthResponseDTO;
import com.taskwell.common.dto.EmailUsernameRequest;
import com.taskwell.common.dto.RegisterUserRequestDTO;
import com.taskwell.common.dto.ResetPasswordRequest;
import com.taskwell.common.dto.SignupRequestDTO;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/auth")
@Validated
public class AuthController {

  private final AuthService authService;

  public AuthController(AuthService authService) {
    this.authService = authService;
  }

  @PostMapping("/signup")
  public ResponseEntity<SignupResponse> signup(@Valid @RequestBody SignupRequestDTO request) {
    log.info("signup", request);

    SignupResponse response = authService.signup(request);

    return ResponseEntity.status(HttpStatus.CREATED).body(response);
  }

  @PostMapping("/forgot-password")
  public ResponseEntity<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
    log.info("forgot-password", request);

    authService.forgotPassword(request);

    return ResponseEntity.noContent().build();
  }

  @PostMapping("/register-user")
  public ResponseEntity<Void> registerUser(
      @Valid @RequestBody RegisterUserRequestDTO request, HttpServletRequest httpRequest) {
    log.info("register-user", request);

    String authHeader = extractBearerToken(httpRequest);

    authService.registerUser(request, authHeader);

    return ResponseEntity.noContent().build();
  }

  @PutMapping("/users/{id}")
  public ResponseEntity<Void> updateUser(
      @PathVariable @NotNull Long id,
      @Valid @RequestBody EmailUsernameRequest request,
      HttpServletRequest httpRequest) {
    log.info("update userId={} requested; request={}", id, request);

    String authHeader = extractBearerToken(httpRequest);

    authService.updateUser(id, request, authHeader);

    return ResponseEntity.noContent().build();
  }

  @PutMapping("/users/{id}/sync")
  public ResponseEntity<Void> syncUser(
      @PathVariable @NotNull Long id,
      @Valid @RequestBody EmailUsernameRequest request,
      HttpServletRequest httpRequest) {
    log.info("sync userId={} requested; request={}", id, request);

    String authHeader = extractBearerToken(httpRequest);

    authService.syncUser(id, request, authHeader);

    return ResponseEntity.noContent().build();
  }

  @PostMapping("/login")
  public ResponseEntity<AuthResponseDTO> login(
      @Valid @RequestBody AuthRequestDTO request, HttpServletResponse response) {
    log.info("login", request);

    AuthService.Tokens tokens = authService.login(request);

    addRefreshCookie(response, tokens.refreshToken());

    return ResponseEntity.ok(new AuthResponseDTO(tokens.accessToken()));
  }

  @PostMapping("/refresh")
  public ResponseEntity<AuthResponseDTO> refresh(
      @CookieValue(value = "REFRESH_TOKEN", required = false) String refreshToken,
      HttpServletResponse response) {
    log.info("refresh");

    AuthService.Tokens tokens = authService.refresh(refreshToken);

    addRefreshCookie(response, tokens.refreshToken());

    return ResponseEntity.ok(new AuthResponseDTO(tokens.accessToken()));
  }

  @PostMapping("/logout")
  public ResponseEntity<Void> logout(
      @CookieValue(value = "REFRESH_TOKEN", required = false) String refreshToken,
      HttpServletResponse response) {
    log.info("logout");

    authService.logout(refreshToken);

    addRefreshCookie(response, null);

    return ResponseEntity.noContent().build();
  }

  @PostMapping("/verify-email")
  public ResponseEntity<Void> verifyEmail(
      @Valid @RequestBody AuthService.VerifyEmailRequest request) {
    log.info("verify-email", request);

    authService.verifyEmail(request);

    return ResponseEntity.noContent().build();
  }

  @PostMapping("/reset-password")
  public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
    log.info("reset-password", request);

    authService.resetPassword(request);

    return ResponseEntity.noContent().build();
  }

  private String extractBearerToken(HttpServletRequest request) {
    return request == null ? null : request.getHeader("Authorization");
  }

  private void addRefreshCookie(HttpServletResponse response, String refreshToken) {
    Cookie cookie = new Cookie("REFRESH_TOKEN", refreshToken);

    cookie.setHttpOnly(true);
    cookie.setSecure(false);
    cookie.setPath("/");
    cookie.setMaxAge(refreshToken == null ? 0 : 7 * 24 * 60 * 60);

    response.addCookie(cookie);
  }
}
