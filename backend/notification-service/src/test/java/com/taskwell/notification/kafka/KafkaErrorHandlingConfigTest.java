package com.taskwell.notification.kafka;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.taskwell.common.dto.NotificationCreateDTO;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import org.apache.kafka.clients.consumer.Consumer;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.kafka.core.KafkaOperations;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.listener.ListenerExecutionFailedException;
import org.springframework.kafka.listener.MessageListenerContainer;
import org.springframework.kafka.support.serializer.DeserializationException;

@SuppressWarnings({"unchecked", "rawtypes"})
class KafkaErrorHandlingConfigTest {

  private KafkaOperations<Object, Object> operations;
  private DefaultErrorHandler handler;
  private Consumer<?, ?> consumer;
  private MessageListenerContainer container;
  private ConsumerRecord<Object, Object> record;

  @BeforeEach
  void setUp() {
    operations = mock(KafkaOperations.class);
    org.mockito.Mockito.when(operations.isTransactional()).thenReturn(false);
    org.mockito.Mockito.when(operations.send(any(ProducerRecord.class)))
        .thenReturn(CompletableFuture.completedFuture(null));
    handler = KafkaErrorHandlingConfig.buildErrorHandler(operations);
    consumer = mock(Consumer.class);
    container = mock(MessageListenerContainer.class);
    record =
        new ConsumerRecord<>(
            "new_notifications",
            0,
            2L,
            null,
            new NotificationCreateDTO("task", 5L, "updated", null));
  }

  @Test
  void dataIntegrityViolationGoesToDeadLetterTopicWithoutRetry() {
    var ex =
        new ListenerExecutionFailedException(
            "boom", new DataIntegrityViolationException("null account_id"));

    handler.handleRemaining(ex, List.of(record), consumer, container);

    ArgumentCaptor<ProducerRecord> captor = ArgumentCaptor.forClass(ProducerRecord.class);
    verify(operations).send(captor.capture());
    assertThat(captor.getValue().topic()).isEqualTo("new_notifications.DLT");
  }

  @Test
  void illegalArgumentGoesToDeadLetterTopicWithoutRetry() {
    var ex = new ListenerExecutionFailedException("boom", new IllegalArgumentException("x"));

    handler.handleRemaining(ex, List.of(record), consumer, container);

    verify(operations).send(any(ProducerRecord.class));
  }

  @Test
  void deserializationFailureIsNotRetryable() {
    var ex =
        new ListenerExecutionFailedException(
            "boom", new DeserializationException("bad", new byte[0], false, null));

    handler.handleRemaining(ex, List.of(record), consumer, container);

    verify(operations).send(any(ProducerRecord.class));
  }

  @Test
  void transientFailureIsRetriedAndNotDeadLetteredImmediately() {
    var ex = new ListenerExecutionFailedException("boom", new IllegalStateException("db down"));

    try {
      handler.handleRemaining(ex, List.of(record), consumer, container);
    } catch (RuntimeException ignored) {
    }

    verify(operations, never()).send(any(ProducerRecord.class));
  }

  @Test
  void backOffIsBounded() {
    assertThat(KafkaErrorHandlingConfig.MAX_RETRIES).isEqualTo(3L);
    assertThat(KafkaErrorHandlingConfig.RETRY_INTERVAL_MS).isPositive();
  }
}
