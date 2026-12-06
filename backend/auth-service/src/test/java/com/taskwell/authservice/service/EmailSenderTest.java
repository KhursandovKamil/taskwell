package com.taskwell.authservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

class EmailSenderTest {

  private JavaMailSender mailSender;
  private EmailSender emailSender;

  @BeforeEach
  void setUp() {
    mailSender = mock(JavaMailSender.class);
    emailSender = new EmailSender(mailSender, "noreply@taskwell.local", 86400L, 3600L);
  }

  @Test
  void sendVerificationEmailShouldSendMailContainingTokenAndExpiry() {
    emailSender.sendVerificationEmail("user@example.com", "abc123def456");

    SimpleMailMessage message = capturedMessage();
    assertThat(message.getFrom()).isEqualTo("noreply@taskwell.local");
    assertThat(message.getTo()[0]).isEqualTo("user@example.com");
    assertThat(message.getSubject()).containsIgnoringCase("verif");
    assertThat(message.getText()).contains("abc123def456");
    assertThat(message.getText()).contains("1440 minutes");
    assertThat(message.getText()).contains("86400 seconds");
  }

  @Test
  void sendTempPasswordEmailShouldSendMailContainingTempPasswordAndExpiry() {
    emailSender.sendTempPasswordEmail("user@example.com", "tmp-pass-987");

    SimpleMailMessage message = capturedMessage();
    assertThat(message.getTo()[0]).isEqualTo("user@example.com");
    assertThat(message.getSubject()).containsIgnoringCase("temporary password");
    assertThat(message.getText()).contains("tmp-pass-987");
    assertThat(message.getText()).contains("60 minutes");
    assertThat(message.getText()).contains("3600 seconds");
  }

  @Test
  void sendVerificationEmailShouldThrowWhenToIsNull() {
    assertThatThrownBy(() -> emailSender.sendVerificationEmail(null, "token"))
        .isInstanceOf(IllegalArgumentException.class)
        .message()
        .contains("to");
    verifyNoInteractions(mailSender);
  }

  @Test
  void sendVerificationEmailShouldThrowWhenToIsBlank() {
    assertThatThrownBy(() -> emailSender.sendVerificationEmail("   ", "token"))
        .isInstanceOf(IllegalArgumentException.class);
    verifyNoInteractions(mailSender);
  }

  @Test
  void sendVerificationEmailShouldThrowWhenTokenIsNull() {
    assertThatThrownBy(() -> emailSender.sendVerificationEmail("user@example.com", null))
        .isInstanceOf(IllegalArgumentException.class)
        .message()
        .contains("token");
    verifyNoInteractions(mailSender);
  }

  @Test
  void sendVerificationEmailShouldThrowWhenTokenIsBlank() {
    assertThatThrownBy(() -> emailSender.sendVerificationEmail("user@example.com", ""))
        .isInstanceOf(IllegalArgumentException.class);
    verifyNoInteractions(mailSender);
  }

  @Test
  void sendTempPasswordEmailShouldThrowWhenToIsNull() {
    assertThatThrownBy(() -> emailSender.sendTempPasswordEmail(null, "tmp"))
        .isInstanceOf(IllegalArgumentException.class);
    verifyNoInteractions(mailSender);
  }

  @Test
  void sendTempPasswordEmailShouldThrowWhenTempPasswordIsNull() {
    assertThatThrownBy(() -> emailSender.sendTempPasswordEmail("user@example.com", null))
        .isInstanceOf(IllegalArgumentException.class)
        .message()
        .contains("tempPassword");
    verifyNoInteractions(mailSender);
  }

  @Test
  void sendVerificationEmailShouldFormatNonHourAlignedTtl() {
    EmailSender shortTtl = new EmailSender(mailSender, "noreply@taskwell.local", 900L, 3600L);

    shortTtl.sendVerificationEmail("user@example.com", "token-1");

    SimpleMailMessage message = capturedMessage();
    assertThat(message.getText()).contains("token-1");
    assertThat(message.getText()).contains("15 minutes");
    assertThat(message.getText()).contains("900 seconds");
  }

  private SimpleMailMessage capturedMessage() {
    ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
    verify(mailSender).send(captor.capture());
    return captor.getValue();
  }
}
