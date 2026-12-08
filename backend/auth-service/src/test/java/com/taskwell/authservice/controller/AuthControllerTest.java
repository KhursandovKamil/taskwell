package com.taskwell.authservice.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskwell.authservice.dto.SignupResponse;
import com.taskwell.authservice.service.AuthService;
import com.taskwell.common.dto.EmailUsernameRequest;
import com.taskwell.common.exception.EmailAlreadyInUseException;
import com.taskwell.common.exception.EmailVerificationTokenExpiredException;
import com.taskwell.common.exception.EmailVerificationTokenNotFoundException;
import com.taskwell.common.exception.InsufficientRoleException;
import com.taskwell.common.exception.InvalidCredentialsException;
import com.taskwell.common.exception.UserNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@WebMvcTest(AuthController.class)
@Import(com.taskwell.common.GlobalExceptionHandler.class)
class AuthControllerTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private ObjectMapper objectMapper;

  @MockBean private AuthService authService;

  @BeforeEach
  void setUp() {
    // no-op
  }

  private String body(Object o) {
    try {
      return objectMapper.writeValueAsString(o);
    } catch (Exception e) {
      throw new RuntimeException(e);
    }
  }

  // ---- signup ----

  @Test
  void signupShouldReturn201AndSignupResponse() throws Exception {
    when(authService.signup(any())).thenReturn(new SignupResponse(42L));

    mockMvc
        .perform(
            post("/auth/signup")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    """
                    {"email":"new@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"jdoe"}
                    """))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.accountId").value(42));
  }

  @Test
  void signupShouldReturn400OnValidationFailure() throws Exception {
    mockMvc
        .perform(
            post("/auth/signup")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"email\":\"  "
                        + " \",\"password\":\"Secret1234\",\"firstName\":\"Jane\",\"lastName\":\"Doe\",\"username\":\"jdoe\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.status").value(400))
        .andExpect(jsonPath("$.fieldErrors").isArray());
  }

  @Test
  void signupShouldReturn409WhenEmailAlreadyInUse() throws Exception {
    doThrow(new EmailAlreadyInUseException("Email already in use")).when(authService).signup(any());

    mockMvc
        .perform(
            post("/auth/signup")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    """
                    {"email":"existing@example.com","password":"Secret1234","firstName":"Jane","lastName":"Doe","username":"jdoe"}
                    """))
        .andExpect(status().isConflict());
  }

  // ---- forgot-password ----

  @Test
  void forgotPasswordShouldReturn204() throws Exception {
    mockMvc
        .perform(
            post("/auth/forgot-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"user@example.com\"}"))
        .andExpect(status().isNoContent());
  }

  @Test
  void forgotPasswordShouldReturn400OnValidationFailure() throws Exception {
    mockMvc
        .perform(
            post("/auth/forgot-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"   \"}"))
        .andExpect(status().isBadRequest());
  }

  // ---- register-user ----

  @Test
  void registerUserShouldReturn204ForOwner() throws Exception {
    mockMvc
        .perform(
            post("/auth/register-user")
                .header("Authorization", "Bearer owner-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    """
                    {"email":"alice@example.com","password":"Secret1234","firstName":"Alice","lastName":"Example","role":"USER","username":"alice"}
                    """))
        .andExpect(status().isNoContent());

    verify(authService).registerUser(any(), eq("Bearer owner-token"));
  }

  @Test
  void registerUserShouldReturn403ForNonOwner() throws Exception {
    doThrow(new InsufficientRoleException("Only OWNER or ADMIN can perform this action"))
        .when(authService)
        .registerUser(any(), anyString());

    mockMvc
        .perform(
            post("/auth/register-user")
                .header("Authorization", "Bearer user-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    """
                    {"email":"alice@example.com","password":"Secret1234","firstName":"Alice","lastName":"Example","role":"USER","username":"alice"}
                    """))
        .andExpect(status().isForbidden());
  }

  @Test
  void registerUserShouldReturn403WhenMissingAuthHeader() throws Exception {
    doThrow(new InsufficientRoleException("Missing or invalid Authorization header"))
        .when(authService)
        .registerUser(any(), isNull());

    mockMvc
        .perform(
            post("/auth/register-user")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    """
                    {"email":"alice@example.com","password":"Secret1234","firstName":"Alice","lastName":"Example","role":"USER","username":"alice"}
                    """))
        .andExpect(status().isForbidden());
  }

  @Test
  void registerUserShouldReturn400OnValidationFailure() throws Exception {
    mockMvc
        .perform(
            post("/auth/register-user")
                .header("Authorization", "Bearer owner-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    """
                    {"email":"alice@example.com","password":"Secret1234","firstName":"Alice","lastName":"Example","role":"USER"}
                    """))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());
  }

  // ---- update user ----

  @Test
  void updateUserShouldReturn204() throws Exception {
    mockMvc
        .perform(
            put("/auth/users/{id}", 7L)
                .header("Authorization", "Bearer owner-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(new EmailUsernameRequest("alice@example.org", "alice_updated"))))
        .andExpect(status().isNoContent());

    verify(authService).updateUser(eq(7L), any(), eq("Bearer owner-token"));
  }

  @Test
  void updateUserShouldReturn404WhenNotFound() throws Exception {
    doThrow(new UserNotFoundException("User not found"))
        .when(authService)
        .updateUser(anyLong(), any(), anyString());

    mockMvc
        .perform(
            put("/auth/users/{id}", 99L)
                .header("Authorization", "Bearer owner-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(new EmailUsernameRequest("a@b.com", "user"))))
        .andExpect(status().isNotFound());
  }

  @Test
  void updateUserShouldReturn403WhenNotOwner() throws Exception {
    doThrow(new InsufficientRoleException("Only OWNER or ADMIN can perform this action"))
        .when(authService)
        .updateUser(anyLong(), any(), anyString());

    mockMvc
        .perform(
            put("/auth/users/{id}", 7L)
                .header("Authorization", "Bearer user-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(new EmailUsernameRequest("a@b.com", "user"))))
        .andExpect(status().isForbidden());
  }

  @Test
  void updateUserShouldReturn400OnValidationFailure() throws Exception {
    mockMvc
        .perform(
            put("/auth/users/{id}", 7L)
                .header("Authorization", "Bearer owner-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"   \",\"username\":\"user\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());
  }

  // ---- sync user ----

  @Test
  void syncUserShouldReturn204() throws Exception {
    mockMvc
        .perform(
            put("/auth/users/{id}/sync", 7L)
                .header("Authorization", "Bearer owner-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(new EmailUsernameRequest("alice@example.org", "alice_updated"))))
        .andExpect(status().isNoContent());

    verify(authService).syncUser(eq(7L), any(), eq("Bearer owner-token"));
  }

  @Test
  void syncUserShouldReturn404WhenNotFound() throws Exception {
    doThrow(new UserNotFoundException("User not found"))
        .when(authService)
        .syncUser(anyLong(), any(), anyString());

    mockMvc
        .perform(
            put("/auth/users/{id}/sync", 99L)
                .header("Authorization", "Bearer owner-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(new EmailUsernameRequest("a@b.com", "user"))))
        .andExpect(status().isNotFound());
  }

  // ---- login ----

  @Test
  void loginShouldReturn200WithAccessTokenAndCookie() throws Exception {
    when(authService.login(any()))
        .thenReturn(new AuthService.Tokens("access-token", "refresh-token"));

    MvcResult result =
        mockMvc
            .perform(
                post("/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\":\"user@example.com\",\"password\":\"Secret1234\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").value("access-token"))
            .andReturn();

    assertThat(result.getResponse().getCookie("REFRESH_TOKEN")).isNotNull();
    assertThat(result.getResponse().getCookie("REFRESH_TOKEN").getValue())
        .isEqualTo("refresh-token");
  }

  @Test
  void loginShouldReturn401ForInvalidCredentials() throws Exception {
    doThrow(new InvalidCredentialsException("Invalid credentials")).when(authService).login(any());

    mockMvc
        .perform(
            post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"user@example.com\",\"password\":\"wrong\"}"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void loginShouldReturn400OnValidationFailure() throws Exception {
    mockMvc
        .perform(
            post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"   \",\"password\":\"Secret1234\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.fieldErrors").isArray());
  }

  // ---- refresh ----

  @Test
  void refreshShouldReturn200WithNewTokenAndCookie() throws Exception {
    when(authService.refresh("old-token"))
        .thenReturn(new AuthService.Tokens("new-access", "new-refresh"));

    MvcResult result =
        mockMvc
            .perform(post("/auth/refresh").cookie(createCookie("old-token")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").value("new-access"))
            .andReturn();

    assertThat(result.getResponse().getCookie("REFRESH_TOKEN")).isNotNull();
    assertThat(result.getResponse().getCookie("REFRESH_TOKEN").getValue()).isEqualTo("new-refresh");
  }

  @Test
  void refreshShouldReturn401WhenCookieMissing() throws Exception {
    doThrow(new InvalidCredentialsException("Refresh token required"))
        .when(authService)
        .refresh(null);

    mockMvc.perform(post("/auth/refresh")).andExpect(status().isUnauthorized());
  }

  // ---- logout ----

  @Test
  void logoutShouldReturn204AndClearCookie() throws Exception {
    MvcResult result =
        mockMvc
            .perform(post("/auth/logout").cookie(createCookie("some-token")))
            .andExpect(status().isNoContent())
            .andReturn();

    assertThat(result.getResponse().getCookie("REFRESH_TOKEN")).isNotNull();
    assertThat(result.getResponse().getCookie("REFRESH_TOKEN").getMaxAge()).isEqualTo(0);
  }

  @Test
  void logoutShouldReturn204WithoutCookie() throws Exception {
    mockMvc.perform(post("/auth/logout")).andExpect(status().isNoContent());
  }

  // ---- verify-email ----

  @Test
  void verifyEmailShouldReturn204() throws Exception {
    mockMvc
        .perform(
            post("/auth/verify-email")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"valid-token\"}"))
        .andExpect(status().isNoContent());
  }

  @Test
  void verifyEmailShouldReturn404WhenTokenNotFound() throws Exception {
    doThrow(new EmailVerificationTokenNotFoundException("Invalid verification token"))
        .when(authService)
        .verifyEmail(any());

    mockMvc
        .perform(
            post("/auth/verify-email")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"unknown\"}"))
        .andExpect(status().isNotFound());
  }

  @Test
  void verifyEmailShouldReturn410WhenTokenExpired() throws Exception {
    doThrow(new EmailVerificationTokenExpiredException("Verification token expired"))
        .when(authService)
        .verifyEmail(any());

    mockMvc
        .perform(
            post("/auth/verify-email")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"expired\"}"))
        .andExpect(status().isGone());
  }

  @Test
  void verifyEmailShouldReturn400OnValidationFailure() throws Exception {
    mockMvc
        .perform(
            post("/auth/verify-email")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"   \"}"))
        .andExpect(status().isBadRequest());
  }

  // ---- reset-password ----

  @Test
  void resetPasswordShouldReturn204() throws Exception {
    mockMvc
        .perform(
            post("/auth/reset-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"email\":\"user@example.com\",\"tempPassword\":\"temp\",\"newPassword\":\"new\"}"))
        .andExpect(status().isNoContent());
  }

  @Test
  void resetPasswordShouldReturn404WhenUserNotFound() throws Exception {
    doThrow(new UserNotFoundException("User not found")).when(authService).resetPassword(any());

    mockMvc
        .perform(
            post("/auth/reset-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"email\":\"missing@example.com\",\"tempPassword\":\"temp\",\"newPassword\":\"new\"}"))
        .andExpect(status().isNotFound());
  }

  @Test
  void resetPasswordShouldReturn401ForInvalidTempPassword() throws Exception {
    doThrow(new InvalidCredentialsException("Invalid temporary password"))
        .when(authService)
        .resetPassword(any());

    mockMvc
        .perform(
            post("/auth/reset-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"email\":\"user@example.com\",\"tempPassword\":\"wrong\",\"newPassword\":\"new\"}"))
        .andExpect(status().isUnauthorized());
  }

  private static jakarta.servlet.http.Cookie createCookie(String value) {
    jakarta.servlet.http.Cookie cookie = new jakarta.servlet.http.Cookie("REFRESH_TOKEN", value);
    cookie.setPath("/");
    return cookie;
  }

  private static String isNull() {
    return null;
  }
}
