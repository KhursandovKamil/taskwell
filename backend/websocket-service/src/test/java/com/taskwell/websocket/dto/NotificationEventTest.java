package com.taskwell.websocket.dto;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class NotificationEventTest {

    @Test
    void recordHoldsAllFields() {
        NotificationEvent event =
                new NotificationEvent("task", 42L, "Task created", "New task", "/tasks/42");

        assertThat(event.entityType()).isEqualTo("task");
        assertThat(event.entityId()).isEqualTo(42L);
        assertThat(event.title()).isEqualTo("Task created");
        assertThat(event.message()).isEqualTo("New task");
        assertThat(event.url()).isEqualTo("/tasks/42");
    }

    @Test
    void nullFieldsAreAllowed() {
        NotificationEvent event = new NotificationEvent(null, null, null, null, null);

        assertThat(event.entityType()).isNull();
        assertThat(event.entityId()).isNull();
        assertThat(event.title()).isNull();
        assertThat(event.message()).isNull();
        assertThat(event.url()).isNull();
    }

    @Test
    void equalsAndHashCodeAreValueBased() {
        NotificationEvent a = new NotificationEvent("task", 1L, "t", "m", "/u");
        NotificationEvent b = new NotificationEvent("task", 1L, "t", "m", "/u");

        assertThat(a).isEqualTo(b);
        assertThat(a.hashCode()).isEqualTo(b.hashCode());
    }
}
