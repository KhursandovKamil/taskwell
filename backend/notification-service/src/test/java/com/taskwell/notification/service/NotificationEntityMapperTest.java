package com.taskwell.notification.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.common.dto.NotificationDTO;
import com.taskwell.notification.entity.Notification;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

class NotificationEntityMapperTest {

  private final NotificationEntityMapper mapper = Mappers.getMapper(NotificationEntityMapper.class);

  @Test
  void toDTO_readEntity_mapsIsReadTrue() {
    Notification entity = new Notification("task", 1L, "updated", 1L);
    entity.setRead(true);

    NotificationDTO dto = mapper.toDTO(entity);

    assertThat(dto.isRead()).isTrue();
  }

  @Test
  void toDTO_unreadEntity_mapsIsReadFalse() {
    Notification entity = new Notification("task", 1L, "updated", 1L);

    NotificationDTO dto = mapper.toDTO(entity);

    assertThat(dto.isRead()).isFalse();
  }
}
