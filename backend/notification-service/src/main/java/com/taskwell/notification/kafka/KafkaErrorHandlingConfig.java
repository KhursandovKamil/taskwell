package com.taskwell.notification.kafka;

import java.util.LinkedHashMap;
import java.util.Map;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.serialization.ByteArraySerializer;
import org.apache.kafka.common.serialization.Serializer;
import org.apache.kafka.common.serialization.StringSerializer;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.boot.kafka.autoconfigure.KafkaProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.kafka.core.DefaultKafkaProducerFactory;
import org.springframework.kafka.core.KafkaOperations;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.CommonErrorHandler;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.support.serializer.DelegatingByTypeSerializer;
import org.springframework.kafka.support.serializer.JacksonJsonSerializer;
import org.springframework.util.backoff.FixedBackOff;

@Configuration
public class KafkaErrorHandlingConfig implements DisposableBean {

  static final long RETRY_INTERVAL_MS = 1000L;
  static final long MAX_RETRIES = 3L;

  private DefaultKafkaProducerFactory<Object, Object> deadLetterProducerFactory;

  @SuppressWarnings("unchecked")
  static DefaultKafkaProducerFactory<Object, Object> buildProducerFactory(
      KafkaProperties properties) {
    return new DefaultKafkaProducerFactory<>(
        properties.buildProducerProperties(),
        (Serializer<Object>) (Serializer<?>) new StringSerializer(),
        deadLetterValueSerializer());
  }

  static Serializer<Object> deadLetterValueSerializer() {
    Map<Class<?>, Serializer<?>> delegates = new LinkedHashMap<>();
    delegates.put(byte[].class, new ByteArraySerializer());
    delegates.put(String.class, new StringSerializer());
    delegates.put(Object.class, new JacksonJsonSerializer<>());
    return new DelegatingByTypeSerializer(delegates, true);
  }

  @Bean
  public CommonErrorHandler kafkaErrorHandler(KafkaProperties properties) {
    deadLetterProducerFactory = buildProducerFactory(properties);
    return buildErrorHandler(new KafkaTemplate<>(deadLetterProducerFactory));
  }

  @Override
  public void destroy() {
    if (deadLetterProducerFactory != null) {
      deadLetterProducerFactory.destroy();
    }
  }

  static DefaultErrorHandler buildErrorHandler(KafkaOperations<Object, Object> operations) {
    var handler =
        new DefaultErrorHandler(
            new DeadLetterPublishingRecoverer(
                operations, (record, ex) -> new TopicPartition(record.topic() + ".DLT", -1)),
            new FixedBackOff(RETRY_INTERVAL_MS, MAX_RETRIES));

    handler.addNotRetryableExceptions(
        DataIntegrityViolationException.class, IllegalArgumentException.class);

    return handler;
  }
}
