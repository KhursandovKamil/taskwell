package com.taskwell.notification.kafka;

import java.util.Map;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.serialization.ByteArraySerializer;
import org.apache.kafka.common.serialization.StringSerializer;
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
public class KafkaErrorHandlingConfig {

  static final long RETRY_INTERVAL_MS = 1000L;
  static final long MAX_RETRIES = 3L;

  static KafkaTemplate<Object, Object> deadLetterKafkaTemplate(KafkaProperties properties) {
    var serializer =
        new DelegatingByTypeSerializer(
            Map.of(
                byte[].class,
                new ByteArraySerializer(),
                String.class,
                new StringSerializer(),
                Object.class,
                new JacksonJsonSerializer<>()),
            true);

    var factory =
        new DefaultKafkaProducerFactory<Object, Object>(
            properties.buildProducerProperties(),
            new DelegatingByTypeSerializer(Map.of(String.class, new StringSerializer())),
            serializer);

    return new KafkaTemplate<>(factory);
  }

  @Bean
  public CommonErrorHandler kafkaErrorHandler(KafkaProperties properties) {
    return buildErrorHandler(deadLetterKafkaTemplate(properties));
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
