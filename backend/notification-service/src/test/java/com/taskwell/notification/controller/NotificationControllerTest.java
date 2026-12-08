package com.taskwell.notification.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.notification.NotificationServiceApplication;
import com.taskwell.notification.entity.Notification;
import com.taskwell.notification.repository.NotificationRepository;
import com.taskwell.notification.security.JwtTestContextInitializer;
import com.taskwell.notification.security.JwtTestKeys;
import com.taskwell.notification.test.MigrationUtil;
import java.security.KeyPair;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    classes = NotificationServiceApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@ContextConfiguration(initializers = JwtTestContextInitializer.class)
class NotificationControllerTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private NotificationRepository notificationRepository;

  @BeforeEach
  void setUp() throws Exception {
    jdbcTemplate.execute("DROP TABLE IF EXISTS notifications");
    MigrationUtil.apply(jdbcTemplate, "V1__create_notifications_table.sql");
    MigrationUtil.apply(jdbcTemplate, "V2__add_account_id_to_notifications_table.sql");

    Long createdId =
        notificationRepository.save(new Notification("task", 101L, "created", 1L)).getId();
    Long updatedId =
        notificationRepository.save(new Notification("task", 102L, "updated", 1L)).getId();
    Long deletedId =
        notificationRepository.save(new Notification("task", 103L, "deleted", 1L)).getId();
    LocalDateTime now = LocalDateTime.now();

    jdbcTemplate.update(
        "UPDATE notifications SET inserted_on = ?, updated_on = ?, account_id = 1 WHERE id = ?",
        now.minusMinutes(2),
        now.minusMinutes(2),
        createdId);
    jdbcTemplate.update(
        "UPDATE notifications SET inserted_on = ?, updated_on = ?, account_id = 1 WHERE id = ?",
        now.minusMinutes(1),
        now.minusMinutes(1),
        updatedId);
    jdbcTemplate.update(
        "UPDATE notifications SET inserted_on = ?, updated_on = ?, account_id = 1 WHERE id = ?",
        now,
        now,
        deletedId);
  }

  @Test
  void shouldRejectRequestWithoutJwt() throws Exception {
    mockMvc.perform(get("/api/notifications")).andExpect(status().isUnauthorized());

    mockMvc.perform(patch("/api/notifications/{id}/read", 1L)).andExpect(status().isUnauthorized());
  }

  @Test
  void shouldReturnPaginatedNotifications() throws Exception {
    mockMvc
        .perform(
            get("/api/notifications?page=0&size=2&sort=insertedOn,desc")
                .header("Authorization", bearerToken(1L)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(3))
        .andExpect(jsonPath("$.content").isArray())
        .andExpect(jsonPath("$.content.length()").value(2))
        .andExpect(jsonPath("$.content[0].eventName").value("deleted"))
        .andExpect(jsonPath("$.content[0].isRead").value(false))
        .andExpect(jsonPath("$.content[0].entityType").value("task"))
        .andExpect(jsonPath("$.content[0].url").value("/tasks/103"))
        .andExpect(jsonPath("$.content[1].eventName").value("updated"));
  }

  @Test
  void shouldReturnSecondPage() throws Exception {
    mockMvc
        .perform(get("/api/notifications?page=1&size=1").header("Authorization", bearerToken(1L)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(3))
        .andExpect(jsonPath("$.content.length()").value(1))
        .andExpect(jsonPath("$.content[0].eventName").value("updated"));
  }

  @Test
  void shouldFilterByReadState() throws Exception {
    notificationRepository.findAll().stream()
        .filter(n -> "deleted".equals(n.getEventName()))
        .findFirst()
        .ifPresent(n -> {
          n.setRead(true);
          notificationRepository.save(n);
        });

    mockMvc
        .perform(get("/api/notifications?isRead=true").header("Authorization", bearerToken(1L)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1))
        .andExpect(jsonPath("$.content[0].eventName").value("deleted"));

    mockMvc
        .perform(get("/api/notifications?isRead=false").header("Authorization", bearerToken(1L)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(2))
        .andExpect(jsonPath("$.content[0].eventName").value("updated"));
  }

  @Test
  void shouldMarkNotificationAsRead() throws Exception {
    Long id =
        notificationRepository.findAll().stream()
            .filter(n -> "created".equals(n.getEventName()))
            .findFirst()
            .orElseThrow()
            .getId();

    mockMvc
        .perform(patch("/api/notifications/{id}/read", id).header("Authorization", bearerToken(1L)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(id))
        .andExpect(jsonPath("$.isRead").value(true));

    assertThat(notificationRepository.findById(id).orElseThrow().isRead()).isTrue();
  }

  @Test
  void shouldRejectMarkReadForOtherAccount() throws Exception {
    Long id =
        notificationRepository.findAll().stream()
            .filter(n -> "created".equals(n.getEventName()))
            .findFirst()
            .orElseThrow()
            .getId();

    mockMvc
        .perform(patch("/api/notifications/{id}/read", id).header("Authorization", bearerToken(2L)))
        .andExpect(status().isForbidden());
  }

  @Test
  void shouldReturnNotFoundWhenMarkingUnknownNotificationRead() throws Exception {
    mockMvc
        .perform(
            patch("/api/notifications/{id}/read", 999L).header("Authorization", bearerToken(1L)))
        .andExpect(status().isNotFound());
  }

  @Test
  void shouldBulkMarkNotificationsAsRead() throws Exception {
    List<Long> ids =
        notificationRepository.findAll().stream().limit(2).map(Notification::getId).toList();
    String body =
        """
        {
            "ids": %s
        }
        """
            .formatted(ids);

    mockMvc
        .perform(
            patch("/api/notifications/bulk/read")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken(1L)))
        .andExpect(status().isNoContent());

    ids.forEach(
        id -> assertThat(notificationRepository.findById(id).orElseThrow().isRead()).isTrue());
  }

  @Test
  void shouldBulkMarkNotificationsAsUnread() throws Exception {
    List<Long> ids =
        notificationRepository.findAll().stream().limit(2).map(Notification::getId).toList();

    ids.forEach(id ->
        notificationRepository
            .findById(id)
            .ifPresent(n -> {
              n.setRead(true);
              notificationRepository.save(n);
            }));

    String body =
        """
        {
            "ids": %s
        }
        """
            .formatted(ids);

    mockMvc
        .perform(
            patch("/api/notifications/bulk/unread")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken(1L)))
        .andExpect(status().isNoContent());

    ids.forEach(
        id -> assertThat(notificationRepository.findById(id).orElseThrow().isRead()).isFalse());
  }

  @Test
  void shouldBulkDeleteNotifications() throws Exception {
    List<Long> ids =
        notificationRepository.findAll().stream().limit(2).map(Notification::getId).toList();
    String body =
        """
        {
            "ids": %s
        }
        """
            .formatted(ids);

    mockMvc
        .perform(
            patch("/api/notifications/bulk/delete")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .header("Authorization", bearerToken(1L)))
        .andExpect(status().isNoContent());

    assertThat(notificationRepository.findAll()).hasSize(1);
    ids.forEach(id -> assertThat(notificationRepository.findById(id)).isEmpty());
  }

  @Test
  void shouldListOnlyNotificationsOfCallersAccount() throws Exception {
    notificationRepository.save(new Notification("task", 201L, "created", 2L));

    mockMvc
        .perform(get("/api/notifications").header("Authorization", bearerToken(1L)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(3));

    mockMvc
        .perform(get("/api/notifications").header("Authorization", bearerToken(2L)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1));
  }

  @Test
  void shouldRejectTamperedJwt() throws Exception {
    String validToken = bearerToken(1L);
    String tokenWithoutBearer = validToken.substring("Bearer ".length());
    char c = tokenWithoutBearer.charAt(5);
    String tampered =
        "Bearer "
            + tokenWithoutBearer.substring(0, 5)
            + (c == 'A' ? 'B' : 'A')
            + tokenWithoutBearer.substring(6);

    mockMvc
        .perform(get("/api/notifications").header("Authorization", tampered))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void shouldRejectExpiredJwt() throws Exception {
    KeyPair keyPair = JwtTestContextInitializer.getTestKeyPair();
    String expiredToken =
        "Bearer " + JwtTestKeys.signJwt(keyPair, "subject-1", "1", "OWNER", "USER", -60);

    mockMvc
        .perform(get("/api/notifications").header("Authorization", expiredToken))
        .andExpect(status().isUnauthorized());
  }

  private String bearerToken(Long accountId) throws Exception {
    KeyPair keyPair = JwtTestContextInitializer.getTestKeyPair();
    return "Bearer "
        + JwtTestKeys.signJwt(
            keyPair, "subject-" + accountId, String.valueOf(accountId), "OWNER", "USER", 900);
  }
}
