package com.taskwell.notification.kafka;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.common.dto.NotificationCreateDTO;
import java.util.Map;
import org.apache.kafka.common.header.internals.RecordHeaders;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.support.serializer.ErrorHandlingDeserializer;
import org.springframework.kafka.support.serializer.JacksonJsonDeserializer;
import tools.jackson.databind.json.JsonMapper;

class KafkaDeserializationTest {

    private static final String TOPIC = "new_notifications";
    private static final Map<String, Object> CONFIGS =
            Map.of(
                    "spring.json.value.default.type",
                    NotificationCreateDTO.class.getName(),
                    "spring.json.trusted.packages",
                    "com.taskwell.notification");

    private ErrorHandlingDeserializer<NotificationCreateDTO> valueDeserializer() {
        JacksonJsonDeserializer<NotificationCreateDTO> delegate = new JacksonJsonDeserializer<>();

        delegate.configure(CONFIGS, false);

        return new ErrorHandlingDeserializer<>(delegate);
    }

    @Test
    void shouldDeserializeValidNotificationCreateDTO() {
        NotificationCreateDTO expected = new NotificationCreateDTO("task", 42L, "created");
        byte[] json = jsonBytes(expected);
        NotificationCreateDTO actual =
                valueDeserializer().deserialize(TOPIC, new RecordHeaders(), json);

        assertThat(actual).isNotNull();
        assertThat(actual.entityType()).isEqualTo(expected.entityType());
        assertThat(actual.entityId()).isEqualTo(expected.entityId());
        assertThat(actual.eventName()).isEqualTo(expected.eventName());
    }

    @Test
    void shouldReturnNullInsteadOfThrowingForMalformedRecord() {
        ErrorHandlingDeserializer<NotificationCreateDTO> deserializer = valueDeserializer();
        NotificationCreateDTO actual =
                deserializer.deserialize(TOPIC, new RecordHeaders(), "{ not valid json".getBytes());

        assertThat(actual).isNull();
    }

    private static byte[] jsonBytes(NotificationCreateDTO event) {
        try {
            return new JsonMapper().writeValueAsBytes(event);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
