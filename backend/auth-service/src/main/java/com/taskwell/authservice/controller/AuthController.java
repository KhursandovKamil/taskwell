package com.taskwell.authservice.controller;

import com.taskwell.authservice.dto.ForgotPasswordRequest;
import com.taskwell.authservice.dto.SignupResponse;
import com.taskwell.authservice.entity.Role;
import com.taskwell.authservice.entity.User;
import com.taskwell.authservice.repository.RefreshTokenRepository;
import com.taskwell.authservice.repository.UserRepository;
import com.taskwell.authservice.security.JwtService;
import com.taskwell.authservice.service.EmailSender;
import com.taskwell.authservice.service.PasswordService;
import com.taskwell.authservice.service.RefreshTokenService;
import com.taskwell.common.dto.AuthRequestDTO;
import com.taskwell.common.dto.AuthResponseDTO;
import com.taskwell.common.dto.RegisterUserRequestDTO;
import com.taskwell.common.dto.ResetPasswordRequest;
import com.taskwell.common.dto.SignupRequestDTO;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.LocalDateTime;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/auth")
public class AuthController {

  private static final int TOKEN_BYTES = 32;

  private final UserRepository userRepository;
  private final RefreshTokenRepository refreshTokenRepository;
  private final PasswordService passwordService;
  private final JwtService jwtService;
  private final RefreshTokenService refreshTokenService;
  private final EmailSender emailSender;
  private final JwtDecoder jwtDecoder;
  private final java.security.SecureRandom secureRandom;
  private final long verificationTokenTtlSeconds;

  public AuthController(
      UserRepository userRepository,
      RefreshTokenRepository refreshTokenRepository,
      PasswordService passwordService,
      JwtService jwtService,
      RefreshTokenService refreshTokenService,
      EmailSender emailSender,
      JwtDecoder jwtDecoder,
      @Value("${auth.email.verification-token-ttl-seconds:86400}")
          long verificationTokenTtlSeconds) {
    this.userRepository = userRepository;
    this.refreshTokenRepository = refreshTokenRepository;
    this.passwordService = passwordService;
    this.jwtService = jwtService;
    this.refreshTokenService = refreshTokenService;
    this.emailSender = emailSender;
    this.jwtDecoder = jwtDecoder;
    this.secureRandom = new java.security.SecureRandom();
    this.verificationTokenTtlSeconds = verificationTokenTtlSeconds;
  }

  @PostMapping("/signup")
  @Transactional
  public ResponseEntity<SignupResponse> signup(@Valid @RequestBody SignupRequestDTO request) {
    if (userRepository.findByEmail(request.email()).isPresent()) {
      return ResponseEntity.status(HttpStatus.CONFLICT).build();
    }

    User account = new User();
    account.setEmail(request.email());
    account.setPasswordHash(passwordService.hashPassword(request.password()));
    account.setFirstName(request.firstName());
    account.setLastName(request.lastName());
    account.setRole(Role.OWNER);
    account.setParentId(null);
    account.setIsVerified(false);

    String token = generateToken();
    account.setEmailVerificationToken(token);
    account.setEmailVerificationExpiresAt(
        LocalDateTime.now().plusSeconds(verificationTokenTtlSeconds));

    userRepository.save(account);
    userRepository.flush();

    emailSender.sendVerificationEmail(request.email(), token);

    log.info("signup accountId={} email={}", account.getId(), request.email());
    return ResponseEntity.ok(new SignupResponse(account.getId()));
  }

  @PostMapping("/forgot-password")
  @Transactional
  public ResponseEntity<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
    Optional<User> optional = userRepository.findByEmail(request.email());
    if (optional.isPresent()) {
      User user = optional.get();
      String tempPassword = generateToken();
      user.setPasswordHash(passwordService.hashPassword(tempPassword));
      userRepository.save(user);
      emailSender.sendTempPasswordEmail(request.email(), tempPassword);
      log.info("forgotPassword email={}", request.email());
    }
    return ResponseEntity.noContent().build();
  }

  @PostMapping("/register-user")
  @Transactional
  public ResponseEntity<Void> registerUser(
      @Valid @RequestBody RegisterUserRequestDTO request, HttpServletRequest httpRequest) {
    String authHeader = httpRequest.getHeader("Authorization");
    if (authHeader == null || !authHeader.startsWith("Bearer ")) {
      throw new AccessDeniedException("Missing or invalid Authorization header");
    }
    String rawToken = authHeader.substring(7);
    Jwt jwt;
    try {
      jwt = jwtDecoder.decode(rawToken);
    } catch (JwtException e) {
      throw new AccessDeniedException("Invalid token");
    }
    String jwtRole = (String) jwt.getClaims().get("role");
    if (!"OWNER".equals(jwtRole) && !"ADMIN".equals(jwtRole)) {
      throw new AccessDeniedException("Only OWNER or ADMIN can register users");
    }
    String accountId = (String) jwt.getClaims().get("account_id");
    if (accountId == null) {
      throw new AccessDeniedException("Unable to determine account from token");
    }

    if (userRepository.findByEmail(request.email()).isPresent()) {
      return ResponseEntity.status(HttpStatus.CONFLICT).build();
    }

    Role role = Role.USER;
    if (request.role() != null && !request.role().isBlank()) {
      try {
        role = Role.valueOf(request.role());
      } catch (IllegalArgumentException e) {
        return ResponseEntity.badRequest().build();
      }
    }

    User user = new User();
    user.setEmail(request.email());
    user.setPasswordHash(passwordService.hashPassword(request.password()));
    user.setFirstName(request.firstName());
    user.setLastName(request.lastName());
    user.setParentId(Long.valueOf(accountId));
    user.setRole(role);
    user.setIsVerified(false);

    String token = generateToken();
    user.setEmailVerificationToken(token);
    user.setEmailVerificationExpiresAt(
        LocalDateTime.now().plusSeconds(verificationTokenTtlSeconds));

    userRepository.save(user);
    userRepository.flush();

    emailSender.sendVerificationEmail(request.email(), token);

    log.info(
        "register-user userId={} email={} accountId={} role={}",
        user.getId(),
        request.email(),
        accountId,
        role);
    return ResponseEntity.ok().build();
  }

  @PostMapping("/login")
  @Transactional
  public ResponseEntity<AuthResponseDTO> login(
      @Valid @RequestBody AuthRequestDTO request, HttpServletResponse response) {
    Optional<User> optional = userRepository.findByEmail(request.email());
    if (optional.isEmpty()) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    }

    User user = optional.get();

    if (!Boolean.TRUE.equals(user.getIsVerified())) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    if (!passwordService.verifyPassword(request.password(), user.getPasswordHash())) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    }

    String accountId =
        user.getParentId() == null
            ? String.valueOf(user.getId())
            : String.valueOf(user.getParentId());
    String type = user.getParentId() == null ? "ACCOUNT" : "USER";
    String accessToken =
        jwtService.generateAccessToken(
            String.valueOf(user.getId()), accountId, user.getRole().name(), type);

    String refreshToken = refreshTokenService.issueRefreshToken(user.getId(), null, null);

    Cookie refreshCookie = new Cookie("REFRESH_TOKEN", refreshToken);
    refreshCookie.setHttpOnly(true);
    refreshCookie.setSecure(false);
    refreshCookie.setPath("/");
    refreshCookie.setMaxAge(7 * 24 * 60 * 60);
    response.addCookie(refreshCookie);

    log.info("login userId={} email={}", user.getId(), request.email());
    return ResponseEntity.ok(new AuthResponseDTO(accessToken));
  }

  @PostMapping("/refresh")
  @Transactional
  public ResponseEntity<AuthResponseDTO> refresh(
      @CookieValue(value = "REFRESH_TOKEN", required = false) String refreshToken,
      HttpServletResponse response) {
    if (refreshToken == null || refreshToken.isBlank()) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    }

    String newRefreshToken = refreshTokenService.rotateRefreshToken(refreshToken, null, null);

    var tokenEntity =
        refreshTokenRepository.findByTokenHash(hashToken(newRefreshToken)).orElse(null);
    if (tokenEntity == null) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    }

    Optional<User> userOpt = userRepository.findById(tokenEntity.getSubjectId());
    if (userOpt.isEmpty()) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    }

    User user = userOpt.get();
    String accountId =
        user.getParentId() == null
            ? String.valueOf(user.getId())
            : String.valueOf(user.getParentId());
    String type = user.getParentId() == null ? "ACCOUNT" : "USER";
    String accessToken =
        jwtService.generateAccessToken(
            String.valueOf(user.getId()), accountId, user.getRole().name(), type);

    Cookie cookie = new Cookie("REFRESH_TOKEN", newRefreshToken);
    cookie.setHttpOnly(true);
    cookie.setSecure(false);
    cookie.setPath("/");
    cookie.setMaxAge(7 * 24 * 60 * 60);
    response.addCookie(cookie);

    log.info("refresh userId={}", user.getId());
    return ResponseEntity.ok(new AuthResponseDTO(accessToken));
  }

  @PostMapping("/logout")
  public ResponseEntity<Void> logout(
      @CookieValue(value = "REFRESH_TOKEN", required = false) String refreshToken,
      HttpServletResponse response) {
    if (refreshToken != null && !refreshToken.isBlank()) {
      refreshTokenService.revokeRefreshToken(refreshToken);
    }

    Cookie cookie = new Cookie("REFRESH_TOKEN", null);
    cookie.setHttpOnly(true);
    cookie.setSecure(false);
    cookie.setPath("/");
    cookie.setMaxAge(0);
    response.addCookie(cookie);

    return ResponseEntity.noContent().build();
  }

  @PostMapping("/verify-email")
  @Transactional
  public ResponseEntity<Void> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
    Optional<User> optional = userRepository.findByEmailVerificationToken(request.token());
    if (optional.isEmpty()) {
      return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
    }

    User user = optional.get();
    if (user.getEmailVerificationExpiresAt() != null
        && user.getEmailVerificationExpiresAt().isBefore(LocalDateTime.now())) {
      return ResponseEntity.status(HttpStatus.GONE).build();
    }

    user.setIsVerified(true);
    user.setEmailVerificationToken(null);
    user.setEmailVerificationExpiresAt(null);
    userRepository.save(user);

    log.info("verify-email userId={}", user.getId());
    return ResponseEntity.noContent().build();
  }

  @PostMapping("/reset-password")
  @Transactional
  public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
    Optional<User> optional = userRepository.findByEmail(request.email());
    if (optional.isEmpty()) {
      return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
    }

    User user = optional.get();

    if (!passwordService.verifyPassword(request.tempPassword(), user.getPasswordHash())) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    }

    user.setPasswordHash(passwordService.hashPassword(request.newPassword()));
    user.setEmailVerificationToken(null);
    user.setEmailVerificationExpiresAt(null);
    userRepository.save(user);

    log.info("reset-password userId={}", user.getId());
    return ResponseEntity.noContent().build();
  }

  private String generateToken() {
    byte[] bytes = new byte[TOKEN_BYTES];
    secureRandom.nextBytes(bytes);
    return java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  private String hashToken(String rawToken) {
    try {
      java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
      return java.util.Base64.getEncoder().encodeToString(md.digest(rawToken.getBytes()));
    } catch (java.security.NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 not available", e);
    }
  }

  public record VerifyEmailRequest(String token) {}
}
