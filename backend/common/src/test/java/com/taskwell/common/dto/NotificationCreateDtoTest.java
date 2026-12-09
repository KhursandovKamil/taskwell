package com.taskwell.common.dto;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class NotificationCreateDtoTest {

  @Test
  void recordHoldsAllFields() {
    var event = new NotificationCreateDTO("task", 42L, "created", 9L);

    assertThat(event.entityType()).isEqualTo("task");
    assertThat(event.entityId()).isEqualTo(42L);
    assertThat(event.eventName()).isEqualTo("created");
    assertThat(event.accountId()).isEqualTo(9L);
  }

  @Test
  void nullFieldsAreAllowed() {
    var event = new NotificationCreateDTO(null, null, null, null);

    assertThat(event.entityType()).isNull();
    assertThat(event.entityId()).isNull();
    assertThat(event.eventName()).isNull();
    assertThat(event.accountId()).isNull();
  }

  @Test
  void equalsAndHashCodeAreValueBased() {
    var a = new NotificationCreateDTO("task", 1L, "created", 1L);
    var b = new NotificationCreateDTO("task", 1L, "created", 1L);

    assertThat(a).isEqualTo(b);
    assertThat(a.hashCode()).isEqualTo(b.hashCode());
  }
}
