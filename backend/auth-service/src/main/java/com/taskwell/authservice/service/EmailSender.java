package com.taskwell.authservice.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class EmailSender {

  private final JavaMailSender mailSender;
  private final String from;
  private final long verificationTokenTtlSeconds;
  private final long tempPasswordTtlSeconds;

  public EmailSender(
      JavaMailSender mailSender,
      @Value("${app.mail.from:noreply@taskwell.local}") String from,
      @Value("${auth.email.verification-token-ttl-seconds:86400}") long verificationTokenTtlSeconds,
      @Value("${auth.email.temp-password-ttl-seconds:3600}") long tempPasswordTtlSeconds) {
    this.mailSender = mailSender;
    this.from = from;
    this.verificationTokenTtlSeconds = verificationTokenTtlSeconds;
    this.tempPasswordTtlSeconds = tempPasswordTtlSeconds;
  }

  public void sendVerificationEmail(String to, String token) {
    validateTo(to);
    if (token == null || token.isBlank()) {
      throw new IllegalArgumentException("token must not be blank");
    }
    long ttlMinutes = verificationTokenTtlSeconds / 60;
    String subject = "Verify your email address";
    String text =
        """
        Hello,

        Your email verification token is: %s

        This token expires in %d minutes (%d seconds). Request a new token if it expires before you verify.

        If you did not create an account, you can ignore this email.

        Regards,
        Taskwell Team
        """
            .formatted(token, ttlMinutes, verificationTokenTtlSeconds);
    send(to, subject, text);
    log.info("sendVerificationEmail to={} ttlSeconds={}", to, verificationTokenTtlSeconds);
  }

  public void sendTempPasswordEmail(String to, String tempPassword) {
    validateTo(to);
    if (tempPassword == null || tempPassword.isBlank()) {
      throw new IllegalArgumentException("tempPassword must not be blank");
    }
    long ttlMinutes = tempPasswordTtlSeconds / 60;
    String subject = "Your temporary password";
    String text =
        """
        Hello,

        Your temporary password is: %s

        This temporary password expires in %d minutes (%d seconds). Sign in with it and reset your password immediately.

        If you did not request a password reset, contact support and change your password.

        Regards,
        Taskwell Team
        """
            .formatted(tempPassword, ttlMinutes, tempPasswordTtlSeconds);
    send(to, subject, text);
    log.info("sendTempPasswordEmail to={} ttlSeconds={}", to, tempPasswordTtlSeconds);
  }

  private void send(String to, String subject, String text) {
    SimpleMailMessage message = new SimpleMailMessage();
    message.setFrom(from);
    message.setTo(to);
    message.setSubject(subject);
    message.setText(text);
    mailSender.send(message);
  }

  private static void validateTo(String to) {
    if (to == null || to.isBlank()) {
      throw new IllegalArgumentException("to must not be blank");
    }
  }
}
