package com.taskwell.authservice.controller;

import com.taskwell.authservice.dto.ForgotPasswordRequest;
import com.taskwell.authservice.dto.SignupResponse;
import com.taskwell.authservice.entity.Role;
import com.taskwell.authservice.entity.User;
import com.taskwell.authservice.repository.UserRepository;
import com.taskwell.authservice.service.EmailSender;
import com.taskwell.authservice.service.PasswordService;
import com.taskwell.common.dto.SignupRequestDTO;
import jakarta.validation.Valid;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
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
  private final PasswordService passwordService;
  private final EmailSender emailSender;
  private final SecureRandom secureRandom;
  private final long verificationTokenTtlSeconds;

  public AuthController(
      UserRepository userRepository,
      PasswordService passwordService,
      EmailSender emailSender,
      @Value("${auth.email.verification-token-ttl-seconds:86400}")
          long verificationTokenTtlSeconds) {
    this.userRepository = userRepository;
    this.passwordService = passwordService;
    this.emailSender = emailSender;
    this.secureRandom = new SecureRandom();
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

  private String generateToken() {
    byte[] bytes = new byte[TOKEN_BYTES];
    secureRandom.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }
}
