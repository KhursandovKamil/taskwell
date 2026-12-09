package com.taskwell.task.cache;

import com.taskwell.common.dto.TaskDTO;
import java.time.Duration;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.retry.RetryPolicy;
import org.springframework.core.retry.RetryTemplate;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@Slf4j
@Component
public class TaskCache {

  private static final String KEY_PREFIX = "task:";
  private static final String TOMBSTONE = "evicted";
  private static final int EVICTION_RETRIES = 2;
  private static final Duration EVICTION_RETRY_DELAY = Duration.ofMillis(100);

  private final StringRedisTemplate redisTemplate;
  private final ObjectMapper objectMapper;
  private final Duration timeToLive;
  private final Duration tombstoneTimeToLive;
  private final RetryTemplate evictionRetry =
      new RetryTemplate(
          RetryPolicy.builder()
              .maxRetries(EVICTION_RETRIES)
              .delay(EVICTION_RETRY_DELAY)
              .includes(DataAccessException.class)
              .build());

  public TaskCache(
      StringRedisTemplate redisTemplate,
      ObjectMapper objectMapper,
      @Value("${task.cache.ttl}") Duration timeToLive,
      @Value("${task.cache.tombstone-ttl}") Duration tombstoneTimeToLive) {
    this.redisTemplate = redisTemplate;
    this.objectMapper = objectMapper;
    this.timeToLive = timeToLive;
    this.tombstoneTimeToLive = tombstoneTimeToLive;
  }

  public Optional<TaskDTO> get(Long id) {
    try {
      return Optional.ofNullable(redisTemplate.opsForValue().get(key(id)))
          .filter(value -> !TOMBSTONE.equals(value))
          .map(json -> objectMapper.readValue(json, TaskDTO.class));
    } catch (DataAccessException | JacksonException e) {
      log.warn("Failed to read task from cache taskId={}", id, e);
      return Optional.empty();
    }
  }

  public void put(TaskDTO task) {
    try {
      redisTemplate
          .opsForValue()
          .setIfAbsent(key(task.id()), objectMapper.writeValueAsString(task), timeToLive);
    } catch (DataAccessException | JacksonException e) {
      log.warn("Failed to cache task taskId={}", task.id(), e);
    }
  }

  public void evictAfterCommit(Long id) {
    if (!TransactionSynchronizationManager.isSynchronizationActive()) {
      evict(id);
      return;
    }
    TransactionSynchronizationManager.registerSynchronization(
        new TransactionSynchronization() {
          @Override
          public void afterCompletion(int status) {
            evict(id);
          }
        });
  }

  private void evict(Long id) {
    try {
      evictionRetry.invoke(
          () -> redisTemplate.opsForValue().set(key(id), TOMBSTONE, tombstoneTimeToLive));
    } catch (DataAccessException e) {
      log.error("Failed to evict task from cache taskId={}", id, e);
    }
  }

  private String key(Long id) {
    return KEY_PREFIX + id;
  }
}
