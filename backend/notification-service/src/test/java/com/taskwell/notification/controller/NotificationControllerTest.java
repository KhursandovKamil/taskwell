package com.taskwell.notification.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskwell.notification.NotificationServiceApplication;
import com.taskwell.notification.entity.Notification;
import com.taskwell.notification.repository.NotificationRepository;
import com.taskwell.notification.test.MigrationUtil;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
        classes = NotificationServiceApplication.class,
        webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
class NotificationControllerTest {

    @Autowired private MockMvc mockMvc;

    @Autowired private JdbcTemplate jdbcTemplate;

    @Autowired private NotificationRepository notificationRepository;

    @BeforeEach
    void setUp() throws Exception {
        jdbcTemplate.execute("DROP TABLE IF EXISTS notifications");
        MigrationUtil.apply(jdbcTemplate, "V1__create_notifications_table.sql");

        Long createdId =
                notificationRepository
                        .save(
                                new Notification(
                                        "task",
                                        101L,
                                        "Task created",
                                        "Task 'Write spec' was created",
                                        "/tasks/101"))
                        .getId();
        Long updatedId =
                notificationRepository
                        .save(
                                new Notification(
                                        "task",
                                        102L,
                                        "Task updated",
                                        "Task 'Write spec' was updated",
                                        "/tasks/102"))
                        .getId();
        Long deletedId =
                notificationRepository
                        .save(
                                new Notification(
                                        "task",
                                        103L,
                                        "Task deleted",
                                        "Task 'Old task' was deleted",
                                        "/tasks/103"))
                        .getId();

        LocalDateTime now = LocalDateTime.now();
        jdbcTemplate.update(
                "UPDATE notifications SET inserted_on = ?, updated_on = ? WHERE id = ?",
                now.minusMinutes(2),
                now.minusMinutes(2),
                createdId);
        jdbcTemplate.update(
                "UPDATE notifications SET inserted_on = ?, updated_on = ? WHERE id = ?",
                now.minusMinutes(1),
                now.minusMinutes(1),
                updatedId);
        jdbcTemplate.update(
                "UPDATE notifications SET inserted_on = ?, updated_on = ? WHERE id = ?",
                now,
                now,
                deletedId);
    }

    @Test
    void shouldReturnPaginatedNotifications() throws Exception {
        mockMvc.perform(get("/api/notifications?page=0&size=2&sort=createdOn,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].title").value("Task deleted"))
                .andExpect(jsonPath("$.content[0].isRead").value(false))
                .andExpect(jsonPath("$.content[0].entityType").value("task"))
                .andExpect(jsonPath("$.content[0].url").value("/tasks/103"))
                .andExpect(jsonPath("$.content[1].title").value("Task updated"));
    }

    @Test
    void shouldReturnSecondPage() throws Exception {
        mockMvc.perform(get("/api/notifications?page=1&size=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Task updated"));
    }

    @Test
    void shouldFilterByReadState() throws Exception {
        notificationRepository.findAll().stream()
                .filter(n -> "Task deleted".equals(n.getTitle()))
                .findFirst()
                .ifPresent(
                        n -> {
                            n.setRead(true);
                            notificationRepository.save(n);
                        });

        mockMvc.perform(get("/api/notifications?isRead=true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Task deleted"));

        mockMvc.perform(get("/api/notifications?isRead=false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].title").value("Task updated"));
    }

    @Test
    void shouldMarkNotificationAsRead() throws Exception {
        Long id =
                notificationRepository.findAll().stream()
                        .filter(n -> "Task created".equals(n.getTitle()))
                        .findFirst()
                        .orElseThrow()
                        .getId();

        mockMvc.perform(patch("/api/notifications/{id}/read", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.isRead").value(true));

        assertThat(notificationRepository.findById(id).orElseThrow().isRead()).isTrue();
    }

    @Test
    void shouldReturnNotFoundWhenMarkingUnknownNotificationRead() throws Exception {
        mockMvc.perform(patch("/api/notifications/{id}/read", 999L))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldBulkMarkNotificationsAsRead() throws Exception {
        List<Long> ids =
                notificationRepository.findAll().stream()
                        .limit(2)
                        .map(Notification::getId)
                        .toList();

        String body =
                """
                {
                    "ids": %s
                }
                """
                        .formatted(ids);

        mockMvc.perform(
                        patch("/api/notifications/bulk/read")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                .andExpect(status().isNoContent());

        ids.forEach(
                id ->
                        assertThat(notificationRepository.findById(id).orElseThrow().isRead())
                                .isTrue());
    }

    @Test
    void shouldBulkMarkNotificationsAsUnread() throws Exception {
        List<Long> ids =
                notificationRepository.findAll().stream()
                        .limit(2)
                        .map(Notification::getId)
                        .toList();
        ids.forEach(
                id ->
                        notificationRepository
                                .findById(id)
                                .ifPresent(
                                        n -> {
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

        mockMvc.perform(
                        patch("/api/notifications/bulk/unread")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                .andExpect(status().isNoContent());

        ids.forEach(
                id ->
                        assertThat(notificationRepository.findById(id).orElseThrow().isRead())
                                .isFalse());
    }

    @Test
    void shouldBulkDeleteNotifications() throws Exception {
        List<Long> ids =
                notificationRepository.findAll().stream()
                        .limit(2)
                        .map(Notification::getId)
                        .toList();

        String body =
                """
                {
                    "ids": %s
                }
                """
                        .formatted(ids);

        mockMvc.perform(
                        patch("/api/notifications/bulk/delete")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                .andExpect(status().isNoContent());

        assertThat(notificationRepository.findAll()).hasSize(1);
        ids.forEach(id -> assertThat(notificationRepository.findById(id)).isEmpty());
    }
}
