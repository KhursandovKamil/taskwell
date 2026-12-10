package com.taskwell.common.jobs;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.redis.core.StringRedisTemplate;
import tools.jackson.databind.ObjectMapper;

public class JobStore {

  private static final String KEY_PREFIX = "job:";
  private static final String FILE_KEY_SUFFIX = ":file";
  private static final Duration UNFINISHED_TIME_TO_LIVE = Duration.ofDays(1);
  private static final Duration FINISHED_TIME_TO_LIVE = Duration.ofMinutes(10);

  private final StringRedisTemplate redisTemplate;
  private final ObjectMapper objectMapper;

  public JobStore(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
    this.redisTemplate = redisTemplate;
    this.objectMapper = objectMapper;
  }

  public void create(UUID jobId, JobState state) {
    save(jobId, state, UNFINISHED_TIME_TO_LIVE);
  }

  public void complete(UUID jobId, JobState state, JobFile file) {
    redisTemplate.opsForValue().set(fileKey(jobId), file.content(), FINISHED_TIME_TO_LIVE);
    save(jobId, state.done(file), FINISHED_TIME_TO_LIVE);
  }

  public void fail(UUID jobId, JobState state) {
    redisTemplate.delete(fileKey(jobId));
    save(jobId, state.failed(), FINISHED_TIME_TO_LIVE);
  }

  public void delete(UUID jobId) {
    redisTemplate.delete(key(jobId));
  }

  public Optional<JobState> find(UUID jobId) {
    return Optional.ofNullable(redisTemplate.opsForValue().get(key(jobId)))
        .map(json -> objectMapper.readValue(json, JobState.class));
  }

  public Optional<String> findFileContent(UUID jobId) {
    return Optional.ofNullable(redisTemplate.opsForValue().get(fileKey(jobId)));
  }

  private void save(UUID jobId, JobState state, Duration timeToLive) {
    redisTemplate.opsForValue().set(key(jobId), objectMapper.writeValueAsString(state), timeToLive);
  }

  private String key(UUID jobId) {
    return KEY_PREFIX + jobId;
  }

  private String fileKey(UUID jobId) {
    return key(jobId) + FILE_KEY_SUFFIX;
  }
}
