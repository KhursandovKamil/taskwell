package com.taskwell.common.dto;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class NotificationCreateDtoTest {

    @Test
    void recordHoldsAllFields() {
        var event = new NotificationCreateDTO("task", 42L, "created");

        assertThat(event.entityType()).isEqualTo("task");
        assertThat(event.entityId()).isEqualTo(42L);
        assertThat(event.eventName()).isEqualTo("created");
    }

    @Test
    void nullFieldsAreAllowed() {
        var event = new NotificationCreateDTO(null, null, null);

        assertThat(event.entityType()).isNull();
        assertThat(event.entityId()).isNull();
        assertThat(event.eventName()).isNull();
    }

    @Test
    void equalsAndHashCodeAreValueBased() {
        var a = new NotificationCreateDTO("task", 1L, "created");
        var b = new NotificationCreateDTO("task", 1L, "created");

        assertThat(a).isEqualTo(b);
        assertThat(a.hashCode()).isEqualTo(b.hashCode());
    }
}
