package com.taskwell.userservice.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.taskwell.userservice.UserServiceApplication;
import com.taskwell.userservice.security.JwtTestContextInitializer;
import java.util.Date;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(
    classes = UserServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK,
    properties = {
      "spring.datasource.url=jdbc:h2:mem:usermembershiptest;DB_CLOSE_DELAY=-1",
      "spring.datasource.driver-class-name=org.h2.Driver",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
      "spring.jpa.hibernate.ddl-auto=create-drop",
      "spring.flyway.enabled=false"
    })
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
@AutoConfigureMockMvc
class UserMembershipControllerTest {

  private static final long ACCOUNT_ID = 1L;
  private static final long MEMBER_ID = 10L;
  private static final long CALLER_ID = 11L;
  private static final long DELETED_MEMBER_ID = 12L;
  private static final long OTHER_ACCOUNT_ID = 2L;
  private static final long OTHER_ACCOUNT_MEMBER_ID = 20L;

  @Autowired private MockMvc mockMvc;

  @Autowired private JdbcTemplate jdbcTemplate;

  @BeforeEach
  void setUp() {
    jdbcTemplate.update("DELETE FROM users");
    saveUser(ACCOUNT_ID, null, false);
    saveUser(MEMBER_ID, ACCOUNT_ID, false);
    saveUser(CALLER_ID, ACCOUNT_ID, false);
    saveUser(DELETED_MEMBER_ID, ACCOUNT_ID, true);
    saveUser(OTHER_ACCOUNT_ID, null, false);
    saveUser(OTHER_ACCOUNT_MEMBER_ID, OTHER_ACCOUNT_ID, false);
  }

  @ParameterizedTest
  @ValueSource(strings = {"OWNER", "ADMIN", "USER"})
  void membershipShouldExposeOnlyMembershipFieldsToEveryRole(String role) throws Exception {
    getMembership(MEMBER_ID, role)
        .andExpect(status().isOk())
        .andExpect(content().json("{\"id\":10,\"parentId\":1,\"isDeleted\":false}", true));
  }

  @ParameterizedTest
  @ValueSource(strings = {"OWNER", "ADMIN", "USER"})
  void membershipShouldHideMembersOfOtherAccounts(String role) throws Exception {
    getMembership(OTHER_ACCOUNT_MEMBER_ID, role)
        .andExpect(status().isNotFound())
        .andExpect(content().string(""));
  }

  @ParameterizedTest
  @ValueSource(longs = {ACCOUNT_ID, OTHER_ACCOUNT_ID, DELETED_MEMBER_ID, 999L})
  void membershipShouldReturnNotFoundForNonMembers(long id) throws Exception {
    getMembership(id, "USER").andExpect(status().isNotFound());
  }

  @Test
  void membershipShouldRequireAuthentication() throws Exception {
    mockMvc.perform(get("/users/{id}/membership", MEMBER_ID)).andExpect(status().isUnauthorized());
  }

  @Test
  void membershipShouldRejectTokenWithoutAccount() throws Exception {
    mockMvc
        .perform(
            get("/users/{id}/membership", MEMBER_ID)
                .header(HttpHeaders.AUTHORIZATION, bearerToken(null, "USER")))
        .andExpect(status().isForbidden());
  }

  @Test
  void fullUserDetailsShouldRemainForbiddenForUserRole() throws Exception {
    mockMvc
        .perform(
            get("/users/{id}", MEMBER_ID)
                .header(HttpHeaders.AUTHORIZATION, bearerToken("1", "USER")))
        .andExpect(status().isForbidden());
  }

  private ResultActions getMembership(long id, String role) throws Exception {
    return mockMvc.perform(
        get("/users/{id}/membership", id)
            .header(HttpHeaders.AUTHORIZATION, bearerToken("1", role)));
  }

  private void saveUser(Long id, Long parentId, boolean isDeleted) {
    jdbcTemplate.update(
        """
        INSERT INTO users (id, parent_id, email, username, first_name, last_name, is_deleted,
          is_hidden, inserted_on, updated_on)
        VALUES (?, ?, ?, ?, 'First', 'Last', ?, FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        """,
        id,
        parentId,
        "user" + id + "@example.com",
        "user" + id,
        isDeleted);
  }

  private String bearerToken(String accountId, String role) throws Exception {
    SignedJWT signedJWT =
        new SignedJWT(
            new JWSHeader(JWSAlgorithm.RS256),
            new JWTClaimsSet.Builder()
                .subject(String.valueOf(CALLER_ID))
                .issueTime(new Date())
                .expirationTime(new Date(System.currentTimeMillis() + 900_000))
                .claim("account_id", accountId)
                .claim("role", role)
                .claim("type", "USER")
                .build());

    signedJWT.sign(new RSASSASigner(JwtTestContextInitializer.getTestKeyPair().getPrivate()));

    return "Bearer " + signedJWT.serialize();
  }
}
