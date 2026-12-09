package com.taskwell.authservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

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
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.client.HttpClientErrorException;

class AuthServiceTest {

  private UserRepository userRepository;
  private RefreshTokenRepository refreshTokenRepository;
  private PasswordService passwordService;
  private JwtService jwtService;
  private RefreshTokenService refreshTokenService;
  private EmailSender emailSender;
  private JwtDecoder jwtDecoder;
  private UserServiceClient userServiceClient;
  private AuthService authService;

  @BeforeEach
  void setUp() {
    userRepository = mock(UserRepository.class);
    refreshTokenRepository = mock(RefreshTokenRepository.class);
    passwordService = mock(PasswordService.class);
    jwtService = mock(JwtService.class);
    refreshTokenService = mock(RefreshTokenService.class);
    emailSender = mock(EmailSender.class);
    jwtDecoder = mock(JwtDecoder.class);
    userServiceClient = mock(UserServiceClient.class);

    authService =
        new AuthService(
            userRepository,
            refreshTokenRepository,
            passwordService,
            jwtService,
            refreshTokenService,
            emailSender,
            jwtDecoder,
            userServiceClient,
            86400L);
  }

  private SignupRequestDTO validSignupRequest() {
    return new SignupRequestDTO("new@example.com", "Secret1234", "Jane", "Doe", "jdoe");
  }

  private User savedUser(Long id) {
    User user = new User();
    user.setId(id);
    user.setEmail("new@example.com");
    user.setPasswordHash("hashed");
    user.setUsername("jdoe");
    user.setRole(Role.OWNER);
    user.setParentId(null);
    user.setIsVerified(false);
    return user;
  }

  @Test
  void signupShouldCreateUserAndReturnSignupResponse() {
    when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());
    when(userRepository.findByUsername("jdoe")).thenReturn(Optional.empty());
    when(passwordService.hashPassword("Secret1234")).thenReturn("hashed");
    when(userRepository.save(any(User.class)))
        .thenAnswer(inv -> {
          User u = inv.getArgument(0);
          u.setId(42L);
          return u;
        });
    when(jwtService.generateAccessToken("42", "42", Role.OWNER.name(), "ACCOUNT"))
        .thenReturn("access-token");

    SignupResponse result = authService.signup(validSignupRequest());

    assertThat(result.accountId()).isEqualTo(42L);
    verify(userRepository).save(any(User.class));
    verify(userRepository).flush();
    verify(userServiceClient)
        .createUser(
            "Bearer access-token",
            new UserServiceClient.CreateUserRequest(42L, "new@example.com", "jdoe", "Jane", "Doe"));
    verify(emailSender).sendVerificationEmail(eq("new@example.com"), anyString());
  }

  @Test
  void signupShouldPropagateDownstreamFailureAndNotSendEmail() {
    when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());
    when(userRepository.findByUsername("jdoe")).thenReturn(Optional.empty());
    when(passwordService.hashPassword("Secret1234")).thenReturn("hashed");
    when(userRepository.save(any(User.class)))
        .thenAnswer(inv -> {
          User u = inv.getArgument(0);
          u.setId(42L);
          return u;
        });
    when(jwtService.generateAccessToken("42", "42", Role.OWNER.name(), "ACCOUNT"))
        .thenReturn("access-token");
    doThrow(
            HttpClientErrorException.create(
                HttpStatus.UNAUTHORIZED, "Unauthorized", HttpHeaders.EMPTY, new byte[0], null))
        .when(userServiceClient)
        .createUser(anyString(), any());

    assertThatThrownBy(() -> authService.signup(validSignupRequest()))
        .isInstanceOf(HttpClientErrorException.Unauthorized.class);
    verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
  }

  private void stubSuccessfulSignup() {
    when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());
    when(userRepository.findByUsername("jdoe")).thenReturn(Optional.empty());
    when(passwordService.hashPassword("Secret1234")).thenReturn("hashed");
    when(userRepository.save(any(User.class)))
        .thenAnswer(inv -> {
          User u = inv.getArgument(0);
          u.setId(42L);
          return u;
        });
    when(jwtService.generateAccessToken("42", "42", Role.OWNER.name(), "ACCOUNT"))
        .thenReturn("access-token");
  }

  @Test
  void signupShouldSendEmailOnlyAfterCommitWhenSynchronizationActive() {
    stubSuccessfulSignup();
    TransactionSynchronizationManager.initSynchronization();
    try {
      authService.signup(validSignupRequest());

      verify(emailSender, never()).sendVerificationEmail(anyString(), anyString());
      List<TransactionSynchronization> synchronizations =
          TransactionSynchronizationManager.getSynchronizations();
      assertThat(synchronizations).hasSize(1);

      synchronizations.get(0).afterCommit();

      verify(emailSender).sendVerificationEmail(eq("new@example.com"), anyString());
    } finally {
      TransactionSynchronizationManager.clearSynchronization();
    }
  }

  @Test
  void signupShouldNotFailWhenEmailSenderThrowsAfterCommit() {
    stubSuccessfulSignup();
    doThrow(new RuntimeException("smtp down"))
        .when(emailSender)
        .sendVerificationEmail(anyString(), anyString());
    TransactionSynchronizationManager.initSynchronization();
    try {
      SignupResponse result = authService.signup(validSignupRequest());

      assertThat(result.accountId()).isEqualTo(42L);
      TransactionSynchronizationManager.getSynchronizations()
          .forEach(TransactionSynchronization::afterCommit);
      verify(emailSender).sendVerificationEmail(eq("new@example.com"), anyString());
    } finally {
      TransactionSynchronizationManager.clearSynchronization();
    }
  }

  @Test
  void signupShouldThrowWhenEmailAlreadyInUse() {
    when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.of(savedUser(1L)));

    assertThatThrownBy(() -> authService.signup(validSignupRequest()))
        .isInstanceOf(EmailAlreadyInUseException.class);
    verify(userRepository, never()).save(any());
  }

  @Test
  void signupShouldThrowWhenUsernameAlreadyInUse() {
    when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());
    when(userRepository.findByUsername("jdoe")).thenReturn(Optional.of(savedUser(1L)));

    assertThatThrownBy(() -> authService.signup(validSignupRequest()))
        .isInstanceOf(UsernameAlreadyInUseException.class);
    verify(userRepository, never()).save(any());
  }

  @Test
  void forgotPasswordShouldUpdateHashAndSendEmailForExistingUser() {
    User user = savedUser(1L);
    when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
    when(passwordService.hashPassword(anyString())).thenReturn("new-hash");

    authService.forgotPassword(new ForgotPasswordRequest("user@example.com"));

    verify(userRepository).save(user);
    verify(emailSender).sendTempPasswordEmail(eq("user@example.com"), anyString());
  }

  @Test
  void forgotPasswordShouldDoNothingForUnknownUser() {
    when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

    authService.forgotPassword(new ForgotPasswordRequest("unknown@example.com"));

    verify(userRepository, never()).save(any());
    verify(emailSender, never()).sendTempPasswordEmail(anyString(), anyString());
  }

  @Test
  void registerUserShouldCreateUserForOwner() {
    RegisterUserRequestDTO request =
        new RegisterUserRequestDTO(
            "alice@example.com", "Secret1234", "Alice", "Example", "USER", "alice");

    Jwt jwt = mock(Jwt.class);
    when(jwt.getClaims()).thenReturn(Map.of("role", "OWNER", "account_id", "1"));
    when(jwtDecoder.decode("token")).thenReturn(jwt);

    when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.empty());
    when(userRepository.findByUsername("alice")).thenReturn(Optional.empty());
    when(passwordService.hashPassword("Secret1234")).thenReturn("hashed");

    User user = savedUser(10L);
    when(userRepository.save(any(User.class))).thenReturn(user);

    authService.registerUser(request, "Bearer token");

    verify(userRepository).save(any(User.class));
    verify(userRepository).flush();
    verify(userServiceClient).createUser(eq("Bearer token"), any());
    verify(emailSender).sendVerificationEmail(eq("alice@example.com"), anyString());
  }

  @Test
  void registerUserShouldThrowWhenRoleIsNotOwnerOrAdmin() {
    RegisterUserRequestDTO request =
        new RegisterUserRequestDTO(
            "alice@example.com", "Secret1234", "Alice", "Example", "USER", "alice");

    Jwt jwt = mock(Jwt.class);
    when(jwt.getClaims()).thenReturn(Map.of("role", "USER", "account_id", "1"));
    when(jwtDecoder.decode("token")).thenReturn(jwt);

    assertThatThrownBy(() -> authService.registerUser(request, "Bearer token"))
        .isInstanceOf(InsufficientRoleException.class);
    verify(userRepository, never()).save(any());
  }

  @Test
  void registerUserShouldThrowWhenMissingBearerHeader() {
    RegisterUserRequestDTO request =
        new RegisterUserRequestDTO(
            "alice@example.com", "Secret1234", "Alice", "Example", "USER", "alice");

    assertThatThrownBy(() -> authService.registerUser(request, null))
        .isInstanceOf(InsufficientRoleException.class);
  }

  @Test
  void registerUserShouldThrowWhenInvalidToken() {
    RegisterUserRequestDTO request =
        new RegisterUserRequestDTO(
            "alice@example.com", "Secret1234", "Alice", "Example", "USER", "alice");

    when(jwtDecoder.decode("bad")).thenThrow(new JwtException("bad token"));

    assertThatThrownBy(() -> authService.registerUser(request, "Bearer bad"))
        .isInstanceOf(InsufficientRoleException.class);
  }

  @Test
  void updateUserShouldUpdateAndSync() {
    EmailUsernameRequest request = new EmailUsernameRequest("alice@example.org", "alice_updated");

    Jwt jwt = mock(Jwt.class);
    when(jwt.getClaims()).thenReturn(Map.of("role", "OWNER", "account_id", "1"));
    when(jwtDecoder.decode("token")).thenReturn(jwt);

    User existing = savedUser(7L);
    when(userRepository.findById(7L)).thenReturn(Optional.of(existing));
    when(userRepository.findByEmail("alice@example.org")).thenReturn(Optional.empty());
    when(userRepository.findByUsername("alice_updated")).thenReturn(Optional.empty());

    authService.updateUser(7L, request, "Bearer token");

    assertThat(existing.getEmail()).isEqualTo("alice@example.org");
    assertThat(existing.getUsername()).isEqualTo("alice_updated");
    verify(userRepository).save(existing);
    verify(userServiceClient).syncUser("Bearer token", 7L, request);
  }

  @Test
  void updateUserShouldThrowWhenUserNotFound() {
    EmailUsernameRequest request = new EmailUsernameRequest("a@b.com", "user");
    Jwt jwt = mock(Jwt.class);
    when(jwt.getClaims()).thenReturn(Map.of("role", "OWNER", "account_id", "1"));
    when(jwtDecoder.decode("token")).thenReturn(jwt);
    when(userRepository.findById(99L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> authService.updateUser(99L, request, "Bearer token"))
        .isInstanceOf(UserNotFoundException.class);
  }

  @Test
  void syncUserShouldUpdateAuthDbOnly() {
    EmailUsernameRequest request = new EmailUsernameRequest("alice@example.org", "alice_updated");

    Jwt jwt = mock(Jwt.class);
    when(jwt.getClaims()).thenReturn(Map.of("role", "OWNER", "account_id", "1"));
    when(jwtDecoder.decode("token")).thenReturn(jwt);

    User existing = savedUser(7L);
    when(userRepository.findById(7L)).thenReturn(Optional.of(existing));
    when(userRepository.findByEmail("alice@example.org")).thenReturn(Optional.empty());
    when(userRepository.findByUsername("alice_updated")).thenReturn(Optional.empty());

    authService.syncUser(7L, request, "Bearer token");

    assertThat(existing.getEmail()).isEqualTo("alice@example.org");
    assertThat(existing.getUsername()).isEqualTo("alice_updated");
    verify(userRepository).save(existing);
    verify(userServiceClient, never()).syncUser(anyString(), any(), any());
  }

  @Test
  void loginShouldReturnTokensForVerifiedUser() {
    AuthRequestDTO request = new AuthRequestDTO("user@example.com", "Secret1234");
    User user = savedUser(3L);
    user.setIsVerified(true);
    user.setParentId(null);

    when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
    when(passwordService.verifyPassword("Secret1234", "hashed")).thenReturn(true);
    when(jwtService.generateAccessToken("3", "3", "OWNER", "ACCOUNT")).thenReturn("access-token");
    when(refreshTokenService.issueRefreshToken(3L, null, null)).thenReturn("refresh-token");

    AuthService.Tokens tokens = authService.login(request);

    assertThat(tokens.accessToken()).isEqualTo("access-token");
    assertThat(tokens.refreshToken()).isEqualTo("refresh-token");
  }

  @Test
  void loginShouldThrowWhenUserNotFound() {
    when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

    assertThatThrownBy(
            () -> authService.login(new AuthRequestDTO("missing@example.com", "password")))
        .isInstanceOf(InvalidCredentialsException.class);
  }

  @Test
  void loginShouldThrowWhenNotVerified() {
    User user = savedUser(3L);
    user.setIsVerified(false);
    when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));

    assertThatThrownBy(() -> authService.login(new AuthRequestDTO("user@example.com", "password")))
        .isInstanceOf(InsufficientRoleException.class);
  }

  @Test
  void loginShouldThrowWhenWrongPassword() {
    User user = savedUser(3L);
    user.setIsVerified(true);
    when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
    when(passwordService.verifyPassword("wrong", "hashed")).thenReturn(false);

    assertThatThrownBy(() -> authService.login(new AuthRequestDTO("user@example.com", "wrong")))
        .isInstanceOf(InvalidCredentialsException.class);
  }

  @Test
  void refreshShouldReturnNewTokens() {
    String oldToken = "old-refresh";
    String newToken = "new-refresh";
    when(refreshTokenService.rotateRefreshToken(oldToken, null, null)).thenReturn(newToken);

    var tokenEntity =
        new com.taskwell.authservice.entity.RefreshToken(
            3L, "hash", LocalDateTime.now().plusDays(7), null, null);
    tokenEntity.setId(1L);
    when(refreshTokenRepository.findByTokenHash(anyString())).thenReturn(Optional.of(tokenEntity));

    User user = savedUser(3L);
    user.setParentId(null);
    when(userRepository.findById(3L)).thenReturn(Optional.of(user));
    when(jwtService.generateAccessToken("3", "3", "OWNER", "ACCOUNT")).thenReturn("access-token");

    AuthService.Tokens tokens = authService.refresh(oldToken);

    assertThat(tokens.accessToken()).isEqualTo("access-token");
    assertThat(tokens.refreshToken()).isEqualTo(newToken);
  }

  @Test
  void refreshShouldThrowWhenTokenMissing() {
    assertThatThrownBy(() -> authService.refresh(null))
        .isInstanceOf(InvalidCredentialsException.class);
    assertThatThrownBy(() -> authService.refresh(""))
        .isInstanceOf(InvalidCredentialsException.class);
    assertThatThrownBy(() -> authService.refresh("   "))
        .isInstanceOf(InvalidCredentialsException.class);
  }

  @Test
  void refreshShouldThrowWhenTokenInvalid() {
    when(refreshTokenService.rotateRefreshToken("bad-token", null, null))
        .thenThrow(new InvalidCredentialsException("Invalid refresh token"));

    assertThatThrownBy(() -> authService.refresh("bad-token"))
        .isInstanceOf(InvalidCredentialsException.class);
  }

  @Test
  void logoutShouldRevokeTokenWhenPresent() {
    authService.logout("some-token");
    verify(refreshTokenService).revokeRefreshToken("some-token");
  }

  @Test
  void logoutShouldDoNothingWhenTokenNull() {
    authService.logout(null);
    verify(refreshTokenService, never()).revokeRefreshToken(anyString());
  }

  @Test
  void verifyEmailShouldMarkUserAsVerified() {
    User user = savedUser(5L);
    user.setEmailVerificationToken("token-123");
    user.setEmailVerificationExpiresAt(LocalDateTime.now().plusHours(1));
    when(userRepository.findByEmailVerificationToken("token-123")).thenReturn(Optional.of(user));

    authService.verifyEmail(new AuthService.VerifyEmailRequest("token-123"));

    assertThat(user.getIsVerified()).isTrue();
    assertThat(user.getEmailVerificationToken()).isNull();
    assertThat(user.getEmailVerificationExpiresAt()).isNull();
    verify(userRepository).save(user);
  }

  @Test
  void verifyEmailShouldThrowWhenTokenNotFound() {
    when(userRepository.findByEmailVerificationToken("unknown")).thenReturn(Optional.empty());

    assertThatThrownBy(() -> authService.verifyEmail(new AuthService.VerifyEmailRequest("unknown")))
        .isInstanceOf(EmailVerificationTokenNotFoundException.class);
  }

  @Test
  void verifyEmailShouldThrowWhenTokenExpired() {
    User user = savedUser(5L);
    user.setEmailVerificationToken("expired-token");
    user.setEmailVerificationExpiresAt(LocalDateTime.now().minusMinutes(1));
    when(userRepository.findByEmailVerificationToken("expired-token"))
        .thenReturn(Optional.of(user));

    assertThatThrownBy(
            () -> authService.verifyEmail(new AuthService.VerifyEmailRequest("expired-token")))
        .isInstanceOf(EmailVerificationTokenExpiredException.class);
  }

  @Test
  void resetPasswordShouldUpdateHashAndClearToken() {
    User user = savedUser(6L);
    user.setPasswordHash("temp-hash");
    when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
    when(passwordService.verifyPassword("temp", "temp-hash")).thenReturn(true);
    when(passwordService.hashPassword("new-pass")).thenReturn("new-hash");

    authService.resetPassword(new ResetPasswordRequest("user@example.com", "temp", "new-pass"));

    assertThat(user.getPasswordHash()).isEqualTo("new-hash");
    assertThat(user.getEmailVerificationToken()).isNull();
    assertThat(user.getEmailVerificationExpiresAt()).isNull();
    verify(userRepository).save(user);
  }

  @Test
  void resetPasswordShouldThrowWhenUserNotFound() {
    when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

    assertThatThrownBy(() ->
            authService.resetPassword(
                new ResetPasswordRequest("missing@example.com", "temp", "new")))
        .isInstanceOf(UserNotFoundException.class);
  }

  @Test
  void resetPasswordShouldThrowWhenWrongTempPassword() {
    User user = savedUser(6L);
    user.setPasswordHash("temp-hash");
    when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
    when(passwordService.verifyPassword("wrong", "temp-hash")).thenReturn(false);

    assertThatThrownBy(() ->
            authService.resetPassword(new ResetPasswordRequest("user@example.com", "wrong", "new")))
        .isInstanceOf(InvalidCredentialsException.class);
  }
}
