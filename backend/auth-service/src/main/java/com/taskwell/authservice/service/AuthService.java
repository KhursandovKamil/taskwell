package com.taskwell.authservice.service;

import com.taskwell.authservice.client.UserServiceClient;
import com.taskwell.authservice.dto.ForgotPasswordRequest;
import com.taskwell.authservice.dto.SignupResponse;
import com.taskwell.authservice.entity.Role;
import com.taskwell.authservice.entity.User;
import com.taskwell.authservice.repository.RefreshTokenRepository;
import com.taskwell.authservice.repository.UserRepository;
import com.taskwell.authservice.security.JwtService;
import com.taskwell.common.dto.AuthRequestDTO;
import com.taskwell.common.dto.EmailUsernameRequest;
import com.taskwell.common.dto.RegisterUserRequestDTO;
import com.taskwell.common.dto.ResetPasswordRequest;
import com.taskwell.common.dto.SignupRequestDTO;
import com.taskwell.common.exception.EmailAlreadyInUseException;
import com.taskwell.common.exception.EmailVerificationTokenExpiredException;
import com.taskwell.common.exception.EmailVerificationTokenNotFoundException;
import com.taskwell.common.exception.InsufficientRoleException;
import com.taskwell.common.exception.InvalidCredentialsException;
import com.taskwell.common.exception.UserNotFoundException;
import com.taskwell.common.exception.UsernameAlreadyInUseException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Slf4j
@Service
@Transactional
public class AuthService {

  public record Tokens(String accessToken, String refreshToken) {}

  public record VerifyEmailRequest(String token) {}

  private static final int TOKEN_BYTES = 32;

  private final UserRepository userRepository;
  private final RefreshTokenRepository refreshTokenRepository;
  private final PasswordService passwordService;
  private final JwtService jwtService;
  private final RefreshTokenService refreshTokenService;
  private final EmailSender emailSender;
  private final JwtDecoder jwtDecoder;
  private final UserServiceClient userServiceClient;
  private final SecureRandom secureRandom;
  private final long verificationTokenTtlSeconds;

  public AuthService(
      UserRepository userRepository,
      RefreshTokenRepository refreshTokenRepository,
      PasswordService passwordService,
      JwtService jwtService,
      RefreshTokenService refreshTokenService,
      EmailSender emailSender,
      JwtDecoder jwtDecoder,
      UserServiceClient userServiceClient,
      @Value("${auth.email.verification-token-ttl-seconds:86400}")
          long verificationTokenTtlSeconds) {
    this.userRepository = userRepository;
    this.refreshTokenRepository = refreshTokenRepository;
    this.passwordService = passwordService;
    this.jwtService = jwtService;
    this.refreshTokenService = refreshTokenService;
    this.emailSender = emailSender;
    this.jwtDecoder = jwtDecoder;
    this.userServiceClient = userServiceClient;
    this.secureRandom = new SecureRandom();
    this.verificationTokenTtlSeconds = verificationTokenTtlSeconds;
  }

  public SignupResponse signup(SignupRequestDTO request) {
    if (userRepository.findByEmail(request.email()).isPresent()) {
      log.warn("signup rejected: email already in use");
      throw new EmailAlreadyInUseException("Email already in use");
    }

    if (userRepository.findByUsername(request.username()).isPresent()) {
      log.warn("signup rejected: username already in use");
      throw new UsernameAlreadyInUseException("Username already in use");
    }

    User user = new User();
    user.setEmail(request.email());
    user.setPasswordHash(passwordService.hashPassword(request.password()));
    user.setUsername(request.username());
    user.setRole(Role.OWNER);
    user.setParentId(null);
    user.setIsVerified(false);

    String token = generateToken();
    user.setEmailVerificationToken(token);
    user.setEmailVerificationExpiresAt(
        LocalDateTime.now().plusSeconds(verificationTokenTtlSeconds));

    userRepository.save(user);
    userRepository.flush();

    String serviceToken =
        jwtService.generateAccessToken(
            String.valueOf(user.getId()),
            String.valueOf(user.getId()),
            Role.OWNER.name(),
            "ACCOUNT");

    userServiceClient.createUser(
        "Bearer " + serviceToken,
        new UserServiceClient.CreateUserRequest(
            user.getId(),
            request.email(),
            request.username(),
            request.firstName(),
            request.lastName()));

    sendVerificationEmailAfterCommit(request.email(), token);

    log.info("signup userId={}", user.getId());
    return new SignupResponse(user.getId());
  }

  public void forgotPassword(ForgotPasswordRequest request) {
    Optional<User> optional = userRepository.findByEmail(request.email());
    if (optional.isPresent()) {
      User user = optional.get();
      String tempPassword = generateToken();
      user.setPasswordHash(passwordService.hashPassword(tempPassword));
      userRepository.save(user);
      emailSender.sendTempPasswordEmail(request.email(), tempPassword);
      log.info("forgotPassword userId={}", user.getId());
    }
  }

  public void registerUser(RegisterUserRequestDTO request, String authHeader) {
    Jwt jwt = requireOwnerOrAdminToken(authHeader);

    String accountId = (String) jwt.getClaims().get("account_id");
    if (accountId == null) {
      throw new InsufficientRoleException("Unable to determine account from token");
    }

    if (userRepository.findByEmail(request.email()).isPresent()) {
      log.warn("register-user rejected: email already in use");
      throw new EmailAlreadyInUseException("Email already in use");
    }
    if (userRepository.findByUsername(request.username()).isPresent()) {
      log.warn("register-user rejected: username already in use");
      throw new UsernameAlreadyInUseException("Username already in use");
    }

    Role role = Role.USER;
    if (request.role() != null && !request.role().isBlank()) {
      try {
        role = Role.valueOf(request.role());
      } catch (IllegalArgumentException e) {
        throw new IllegalArgumentException("Invalid role: " + request.role());
      }
    }

    User user = new User();
    user.setEmail(request.email());
    user.setPasswordHash(passwordService.hashPassword(request.password()));
    user.setUsername(request.username());
    user.setParentId(Long.valueOf(accountId));
    user.setRole(role);
    user.setIsVerified(false);

    String token = generateToken();
    user.setEmailVerificationToken(token);
    user.setEmailVerificationExpiresAt(
        LocalDateTime.now().plusSeconds(verificationTokenTtlSeconds));

    userRepository.save(user);
    userRepository.flush();

    userServiceClient.createUser(
        authHeader,
        new UserServiceClient.CreateUserRequest(
            user.getId(),
            request.email(),
            request.username(),
            request.firstName(),
            request.lastName()));

    sendVerificationEmailAfterCommit(request.email(), token);

    log.info("register-user userId={} accountId={} role={}", user.getId(), accountId, role);
  }

  public void updateUser(Long id, EmailUsernameRequest request, String authHeader) {
    requireOwnerOrAdminToken(authHeader);

    User user =
        userRepository.findById(id).orElseThrow(() -> new UserNotFoundException("User not found"));

    userRepository
        .findByEmail(request.email())
        .filter(other -> !other.getId().equals(id))
        .ifPresent(other -> {
          throw new IllegalArgumentException("Email already in use");
        });
    userRepository
        .findByUsername(request.username())
        .filter(other -> !other.getId().equals(id))
        .ifPresent(other -> {
          throw new IllegalArgumentException("Username already in use");
        });

    user.setEmail(request.email());
    user.setUsername(request.username());
    userRepository.save(user);

    userServiceClient.syncUser(authHeader, id, request);

    log.info("update userId={}", id);
  }

  public void syncUser(Long id, EmailUsernameRequest request, String authHeader) {
    requireOwnerOrAdminToken(authHeader);

    User user =
        userRepository.findById(id).orElseThrow(() -> new UserNotFoundException("User not found"));

    userRepository
        .findByEmail(request.email())
        .filter(other -> !other.getId().equals(id))
        .ifPresent(other -> {
          throw new IllegalArgumentException("Email already in use");
        });
    userRepository
        .findByUsername(request.username())
        .filter(other -> !other.getId().equals(id))
        .ifPresent(other -> {
          throw new IllegalArgumentException("Username already in use");
        });

    user.setEmail(request.email());
    user.setUsername(request.username());
    userRepository.save(user);

    log.info("sync userId={}", id);
  }

  public Tokens login(AuthRequestDTO request) {
    Optional<User> optional = userRepository.findByEmail(request.email());
    if (optional.isEmpty()) {
      throw new InvalidCredentialsException("Invalid credentials");
    }

    User user = optional.get();

    if (!Boolean.TRUE.equals(user.getIsVerified())) {
      throw new InsufficientRoleException("Email not verified");
    }

    if (!passwordService.verifyPassword(request.password(), user.getPasswordHash())) {
      throw new InvalidCredentialsException("Invalid credentials");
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

    log.info("login userId={}", user.getId());
    return new Tokens(accessToken, refreshToken);
  }

  public Tokens refresh(String refreshToken) {
    if (refreshToken == null || refreshToken.isBlank()) {
      throw new InvalidCredentialsException("Refresh token required");
    }

    String newRefreshToken = refreshTokenService.rotateRefreshToken(refreshToken, null, null);

    var tokenEntity =
        refreshTokenRepository.findByTokenHash(hashToken(newRefreshToken)).orElse(null);
    if (tokenEntity == null) {
      throw new InvalidCredentialsException("Invalid refresh token");
    }

    Optional<User> userOpt = userRepository.findById(tokenEntity.getSubjectId());
    if (userOpt.isEmpty()) {
      throw new InvalidCredentialsException("Invalid refresh token");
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

    log.info("refresh userId={}", user.getId());
    return new Tokens(accessToken, newRefreshToken);
  }

  public void logout(String refreshToken) {
    if (refreshToken != null && !refreshToken.isBlank()) {
      refreshTokenService.revokeRefreshToken(refreshToken);
    }
    log.debug("logout");
  }

  public void verifyEmail(VerifyEmailRequest request) {
    Optional<User> optional = userRepository.findByEmailVerificationToken(request.token());
    if (optional.isEmpty()) {
      throw new EmailVerificationTokenNotFoundException("Invalid verification token");
    }

    User user = optional.get();
    if (user.getEmailVerificationExpiresAt() != null
        && user.getEmailVerificationExpiresAt().isBefore(LocalDateTime.now())) {
      throw new EmailVerificationTokenExpiredException("Verification token expired");
    }

    user.setIsVerified(true);
    user.setEmailVerificationToken(null);
    user.setEmailVerificationExpiresAt(null);
    userRepository.save(user);

    log.info("verify-email userId={}", user.getId());
  }

  public void resetPassword(ResetPasswordRequest request) {
    Optional<User> optional = userRepository.findByEmail(request.email());
    if (optional.isEmpty()) {
      throw new UserNotFoundException("User not found");
    }

    User user = optional.get();

    if (!passwordService.verifyPassword(request.tempPassword(), user.getPasswordHash())) {
      throw new InvalidCredentialsException("Invalid temporary password");
    }

    user.setPasswordHash(passwordService.hashPassword(request.newPassword()));
    user.setEmailVerificationToken(null);
    user.setEmailVerificationExpiresAt(null);
    userRepository.save(user);

    log.info("reset-password userId={}", user.getId());
  }

  private void sendVerificationEmailAfterCommit(String email, String token) {
    if (!TransactionSynchronizationManager.isSynchronizationActive()) {
      emailSender.sendVerificationEmail(email, token);
      return;
    }
    TransactionSynchronizationManager.registerSynchronization(
        new TransactionSynchronization() {
          @Override
          public void afterCommit() {
            try {
              emailSender.sendVerificationEmail(email, token);
            } catch (RuntimeException e) {
              log.error("failed to send verification email after commit email={}", email, e);
            }
          }
        });
  }

  private String generateToken() {
    byte[] bytes = new byte[TOKEN_BYTES];
    secureRandom.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  private String hashToken(String rawToken) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      return Base64.getEncoder().encodeToString(md.digest(rawToken.getBytes()));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 not available", e);
    }
  }

  private Jwt requireOwnerOrAdminToken(String authHeader) {
    if (authHeader == null || !authHeader.startsWith("Bearer ")) {
      throw new InsufficientRoleException("Missing or invalid Authorization header");
    }
    String rawToken = authHeader.substring(7);
    Jwt jwt;
    try {
      jwt = jwtDecoder.decode(rawToken);
    } catch (JwtException e) {
      throw new InsufficientRoleException("Invalid token");
    }
    String jwtRole = (String) jwt.getClaims().get("role");
    if (!"OWNER".equals(jwtRole) && !"ADMIN".equals(jwtRole)) {
      throw new InsufficientRoleException("Only OWNER or ADMIN can perform this action");
    }
    return jwt;
  }
}
