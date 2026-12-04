package com.taskwell.notification.consumer;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.common.dto.NotificationEvent;
import java.util.Map;
import org.apache.kafka.common.header.internals.RecordHeaders;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.support.serializer.ErrorHandlingDeserializer;
import org.springframework.kafka.support.serializer.JacksonJsonDeserializer;
import tools.jackson.databind.json.JsonMapper;

class KafkaDeserializationTest {

    private static final String TOPIC = "notifications";
    private static final Map<String, Object> CONFIGS =
            Map.of(
                    "spring.json.value.default.type",
                    NotificationEvent.class.getName(),
                    "spring.json.trusted.packages",
                    "com.taskwell.notification");

    private ErrorHandlingDeserializer<NotificationEvent> valueDeserializer() {
        JacksonJsonDeserializer<NotificationEvent> delegate = new JacksonJsonDeserializer<>();

        delegate.configure(CONFIGS, false);

        return new ErrorHandlingDeserializer<>(delegate);
    }

    @Test
    void shouldDeserializeValidNotificationEvent() {
        NotificationEvent expected =
                new NotificationEvent("task", 42L, "Fix the bug", "Assigned to you", "/tasks/42");
        byte[] json = jsonBytes(expected);
        NotificationEvent actual =
                valueDeserializer().deserialize(TOPIC, new RecordHeaders(), json);

        assertThat(actual).isNotNull();
        assertThat(actual.entityType()).isEqualTo(expected.entityType());
        assertThat(actual.entityId()).isEqualTo(expected.entityId());
        assertThat(actual.title()).isEqualTo(expected.title());
        assertThat(actual.message()).isEqualTo(expected.message());
        assertThat(actual.url()).isEqualTo(expected.url());
    }

    @Test
    void shouldReturnNullInsteadOfThrowingForMalformedRecord() {
        ErrorHandlingDeserializer<NotificationEvent> deserializer = valueDeserializer();
        NotificationEvent actual =
                deserializer.deserialize(TOPIC, new RecordHeaders(), "{ not valid json".getBytes());

        assertThat(actual).isNull();
    }

    private static byte[] jsonBytes(NotificationEvent event) {
        try {
            return new JsonMapper().writeValueAsBytes(event);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
