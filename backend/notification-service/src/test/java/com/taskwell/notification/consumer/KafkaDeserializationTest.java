package com.taskwell.notification.consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

import com.taskwell.task.kafka.TaskNotificationEvent;
import java.util.Map;
import org.apache.kafka.common.header.internals.RecordHeaders;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.support.serializer.ErrorHandlingDeserializer;
import org.springframework.kafka.support.serializer.JacksonJsonDeserializer;
import tools.jackson.databind.json.JsonMapper;

/**
 * Verifies the Kafka value deserialization path used by {@code notification-service}:
 * {@code ErrorHandlingDeserializer} wrapping {@code JacksonJsonDeserializer} for
 * {@code TaskNotificationEvent}.
 *
 * <ul>
 *   <li>A valid JSON value deserializes to a {@code TaskNotificationEvent}.</li>
 *   <li>A malformed / unknown-class record is swallowed by the
 *       {@code ErrorHandlingDeserializer} (returns {@code null}, does not throw) so the
 *       consumer / listener stays alive instead of dying on a single bad record.</li>
 * </ul>
 */
class KafkaDeserializationTest {

    private static final String TOPIC = "notifications";

    private static final Map<String, Object> CONFIGS =
            Map.of(
                    "spring.json.value.default.type",
                    TaskNotificationEvent.class.getName(),
                    "spring.json.trusted.packages",
                    "com.taskwell.task.kafka");

    private ErrorHandlingDeserializer<TaskNotificationEvent> valueDeserializer() {
        JacksonJsonDeserializer<TaskNotificationEvent> delegate = new JacksonJsonDeserializer<>();
        delegate.configure(CONFIGS, false);
        return new ErrorHandlingDeserializer<>(delegate);
    }

    @Test
    void shouldDeserializeValidTaskNotificationEvent() {
        TaskNotificationEvent expected =
                new TaskNotificationEvent(
                        "task", 42L, "Fix the bug", "Assigned to you", "/tasks/42");
        byte[] json = jsonBytes(expected);

        TaskNotificationEvent actual =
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
        ErrorHandlingDeserializer<TaskNotificationEvent> deserializer = valueDeserializer();

        TaskNotificationEvent actual =
                deserializer.deserialize(TOPIC, new RecordHeaders(), "{ not valid json".getBytes());

        assertThat(actual).isNull();
    }

    @Test
    void shouldNotThrowForUnknownClassRecord() {
        ErrorHandlingDeserializer<TaskNotificationEvent> deserializer = valueDeserializer();

        // A record whose type info points at a class that is not trusted / not present
        // must not kill the deserializer (and therefore the listener).
        byte[] unknownClass =
                ("{\"" + "__type" + "\":\"com.unknown.DoesNotExist\",\"entityType\":\"task\"}")
                        .getBytes();

        assertDoesNotThrow(
                () -> deserializer.deserialize(TOPIC, new RecordHeaders(), unknownClass));
    }

    private static byte[] jsonBytes(TaskNotificationEvent event) {
        try {
            return new JsonMapper().writeValueAsBytes(event);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
