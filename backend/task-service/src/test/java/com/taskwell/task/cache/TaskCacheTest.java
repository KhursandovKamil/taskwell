package com.taskwell.task.cache;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.taskwell.common.dto.ChecklistItemDTO;
import com.taskwell.common.dto.TaskDTO;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.json.JsonMapper;

@ExtendWith(MockitoExtension.class)
class TaskCacheTest {

  private static final Duration TTL = Duration.ofMinutes(10);
  private static final Duration TOMBSTONE_TTL = Duration.ofSeconds(30);
  private static final LocalDateTime TIMESTAMP = LocalDateTime.of(2026, 1, 2, 3, 4, 5);
  private static final TaskDTO TASK =
      new TaskDTO(
          7L,
          "Task",
          null,
          "TODO",
          1L,
          5L,
          TIMESTAMP,
          TIMESTAMP,
          List.of(new ChecklistItemDTO(3L, "item", true, TIMESTAMP, TIMESTAMP)));

  @Mock private StringRedisTemplate redisTemplate;
  @Mock private ValueOperations<String, String> valueOperations;
  private TaskCache taskCache;

  @BeforeEach
  void setUp() {
    taskCache = new TaskCache(redisTemplate, JsonMapper.builder().build(), TTL, TOMBSTONE_TTL);
  }

  @AfterEach
  void tearDown() {
    if (TransactionSynchronizationManager.isSynchronizationActive()) {
      TransactionSynchronizationManager.clearSynchronization();
    }
  }

  @Test
  void putStoresTaskWithTimeToLiveAndGetRestoresIt() {
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    ArgumentCaptor<String> json = ArgumentCaptor.forClass(String.class);

    taskCache.put(TASK);

    verify(valueOperations).setIfAbsent(eq("task:7"), json.capture(), eq(TTL));
    when(valueOperations.get("task:7")).thenReturn(json.getValue());
    assertThat(taskCache.get(7L)).contains(TASK);
  }

  @Test
  void getReturnsEmptyOnMiss() {
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);

    assertThat(taskCache.get(7L)).isEmpty();
  }

  @Test
  void getReturnsEmptyWhenStoredValueIsUnreadable() {
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    when(valueOperations.get("task:7")).thenReturn("not json");

    assertThat(taskCache.get(7L)).isEmpty();
  }

  @Test
  void getReturnsEmptyWhenRedisIsUnavailable() {
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    when(valueOperations.get("task:7")).thenThrow(new RedisConnectionFailureException("down"));

    assertThat(taskCache.get(7L)).isEmpty();
  }

  @Test
  void putIgnoresRedisFailure() {
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    doThrow(new RedisConnectionFailureException("down"))
        .when(valueOperations)
        .setIfAbsent(anyString(), anyString(), any(Duration.class));

    assertThatCode(() -> taskCache.put(TASK)).doesNotThrowAnyException();
  }

  @Test
  void getTreatsTombstoneAsMiss() {
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    when(valueOperations.get("task:7")).thenReturn("evicted");

    assertThat(taskCache.get(7L)).isEmpty();
  }

  @Test
  void evictWritesTombstoneImmediatelyOutsideTransaction() {
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);

    taskCache.evictAfterCommit(7L);

    verify(valueOperations).set("task:7", "evicted", TOMBSTONE_TTL);
    verify(redisTemplate, never()).delete("task:7");
  }

  @ParameterizedTest
  @ValueSource(
      ints = {
        TransactionSynchronization.STATUS_COMMITTED,
        TransactionSynchronization.STATUS_ROLLED_BACK,
        TransactionSynchronization.STATUS_UNKNOWN
      })
  void evictWaitsForTransactionCompletionWhateverTheOutcome(int status) {
    TransactionSynchronizationManager.initSynchronization();

    taskCache.evictAfterCommit(7L);

    verifyNoInteractions(redisTemplate);
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    TransactionSynchronizationManager.getSynchronizations()
        .forEach(synchronization -> synchronization.afterCompletion(status));
    verify(valueOperations).set("task:7", "evicted", TOMBSTONE_TTL);
  }

  @Test
  void evictRetriesUntilRedisAcceptsTombstone() {
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    doThrow(new RedisConnectionFailureException("down"))
        .doThrow(new RedisConnectionFailureException("down"))
        .doNothing()
        .when(valueOperations)
        .set("task:7", "evicted", TOMBSTONE_TTL);

    taskCache.evictAfterCommit(7L);

    verify(valueOperations, times(3)).set("task:7", "evicted", TOMBSTONE_TTL);
  }

  @Test
  void evictGivesUpAfterThreeAttemptsWithoutFailingCaller() {
    when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    doThrow(new RedisConnectionFailureException("down"))
        .when(valueOperations)
        .set("task:7", "evicted", TOMBSTONE_TTL);

    assertThatCode(() -> taskCache.evictAfterCommit(7L)).doesNotThrowAnyException();

    verify(valueOperations, times(3)).set("task:7", "evicted", TOMBSTONE_TTL);
  }
}
