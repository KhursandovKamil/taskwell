package com.taskwell.notification.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.taskwell.notification.dto.NotificationDTO;
import com.taskwell.notification.dto.NotificationEvent;
import com.taskwell.notification.entity.Notification;
import com.taskwell.notification.service.NotificationEntityMapperImpl;

class NotificationEntityMapperTest {

    private final NotificationEntityMapperImpl mapper = new NotificationEntityMapperImpl();

    @Test
    void toDTOShouldMapAllFields() {
        Notification entity = new Notification("task", 42L, "Task created", "Task 'x' was created", "/tasks/42");
        entity.setId(7L);
        entity.setRead(true);

        NotificationDTO dto = mapper.toDTO(entity);

        assertThat(dto.id()).isEqualTo(7L);
        assertThat(dto.entityType()).isEqualTo("task");
        assertThat(dto.entityId()).isEqualTo(42L);
        assertThat(dto.isRead()).isTrue();
        assertThat(dto.title()).isEqualTo("Task created");
        assertThat(dto.message()).isEqualTo("Task 'x' was created");
        assertThat(dto.url()).isEqualTo("/tasks/42");
    }

    @Test
    void toDTOShouldHandleNullEntity() {
        assertThat(mapper.toDTO(null)).isNull();
    }

    @Test
    void toDTOsShouldMapEmptyList() {
        assertThat(mapper.toDTOs(List.of())).isEmpty();
    }

    @Test
    void toDTOsShouldMapAll() {
        Notification a = new Notification("task", 1L, "A", "msg A", null);
        a.setId(1L);
        Notification b = new Notification("user", 2L, "B", null, "/url");
        b.setId(2L);
        b.setRead(true);

        List<NotificationDTO> dtos = mapper.toDTOs(List.of(a, b));

        assertThat(dtos).hasSize(2);
        assertThat(dtos.get(0).title()).isEqualTo("A");
        assertThat(dtos.get(0).isRead()).isFalse();
        assertThat(dtos.get(0).message()).isEqualTo("msg A");
        assertThat(dtos.get(1).title()).isEqualTo("B");
        assertThat(dtos.get(1).isRead()).isTrue();
        assertThat(dtos.get(1).url()).isEqualTo("/url");
    }

    @Test
    void toEntityShouldMapEventFields() {
        NotificationEvent event = new NotificationEvent("task", 99L, "Task updated", "updated", "/tasks/99");

        Notification entity = mapper.toEntity(event);

        assertThat(entity.getEntityType()).isEqualTo("task");
        assertThat(entity.getEntityId()).isEqualTo(99L);
        assertThat(entity.getTitle()).isEqualTo("Task updated");
        assertThat(entity.getMessage()).isEqualTo("updated");
        assertThat(entity.getUrl()).isEqualTo("/tasks/99");
        assertThat(entity.isRead()).isFalse();
    }

    @Test
    void toEntityShouldHandleNullEvent() {
        assertThat(mapper.toEntity(null)).isNull();
    }

    @Test
    void toEntityWithNullMessageAndUrl() {
        NotificationEvent event = new NotificationEvent("task", 5L, "T", null, null);

        Notification entity = mapper.toEntity(event);

        assertThat(entity.getMessage()).isNull();
        assertThat(entity.getUrl()).isNull();
        assertThat(entity.getTitle()).isEqualTo("T");
    }
}
