package com.taskwell.notification.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.common.dto.NotificationCreateDTO;
import com.taskwell.common.dto.NotificationDTO;
import com.taskwell.notification.entity.Notification;
import com.taskwell.notification.service.NotificationEntityMapperImpl;
import java.util.List;
import org.junit.jupiter.api.Test;

class NotificationEntityMapperTest {

    private final NotificationEntityMapperImpl mapper = new NotificationEntityMapperImpl();

    @Test
    void toDTOShouldMapAllFields() {
        Notification entity = new Notification("task", 42L, "created");

        entity.setId(7L);
        entity.setRead(true);

        NotificationDTO dto = mapper.toDTO(entity);

        assertThat(dto.id()).isEqualTo(7L);
        assertThat(dto.entityType()).isEqualTo("task");
        assertThat(dto.entityId()).isEqualTo(42L);
        assertThat(dto.eventName()).isEqualTo("created");
        assertThat(dto.isRead()).isTrue();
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
        Notification a = new Notification("task", 1L, "created");

        a.setId(1L);

        Notification b = new Notification("user", 2L, "created");

        b.setId(2L);
        b.setRead(true);

        List<NotificationDTO> dtos = mapper.toDTOs(List.of(a, b));

        assertThat(dtos).hasSize(2);
        assertThat(dtos.get(0).isRead()).isFalse();
        assertThat(dtos.get(1).isRead()).isTrue();
    }

    @Test
    void toEntityShouldMapEventFields() {
        NotificationCreateDTO event = new NotificationCreateDTO("task", 99L, "updated");
        Notification entity = mapper.toEntity(event);

        assertThat(entity.getEntityType()).isEqualTo("task");
        assertThat(entity.getEntityId()).isEqualTo(99L);
        assertThat(entity.getEventName()).isEqualTo("updated");
        assertThat(entity.isRead()).isFalse();
    }

    @Test
    void toEntityShouldHandleNullEvent() {
        assertThat(mapper.toEntity(null)).isNull();
    }
}
