package com.taskwell.common.jobs;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.dao.DataAccessException;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@Slf4j
public class JobService {

  private final Map<String, JobHandler<?>> handlers;
  private final JobStore jobStore;
  private final ThreadPoolTaskExecutor jobExecutor;
  private final ObjectMapper objectMapper;
  private final Validator validator;

  public JobService(
      List<JobHandler<?>> handlers,
      JobStore jobStore,
      ThreadPoolTaskExecutor jobExecutor,
      ObjectMapper objectMapper,
      Validator validator) {
    this.handlers =
        handlers.stream().collect(Collectors.toMap(JobHandler::jobType, Function.identity()));
    this.jobStore = jobStore;
    this.jobExecutor = jobExecutor;
    this.objectMapper = objectMapper;
    this.validator = validator;
  }

  public Optional<UUID> start(String jobType, Map<String, Object> request, JobRequester requester) {
    return Optional.ofNullable(handlers.get(jobType))
        .map(handler -> enqueue(handler, request, requester));
  }

  public Optional<JobState> find(UUID jobId, JobRequester requester) {
    log.debug("Finding job with id={}", jobId);

    return jobStore.find(jobId).filter(state -> state.requester().isSamePerson(requester));
  }

  public Optional<JobFile> findFile(UUID jobId, JobRequester requester) {
    return find(jobId, requester)
        .filter(state -> state.status() == JobStatus.DONE)
        .flatMap(state ->
            jobStore
                .findFileContent(jobId)
                .map(content -> new JobFile(state.filename(), state.contentType(), content)));
  }

  private <T> UUID enqueue(
      JobHandler<T> handler, Map<String, Object> request, JobRequester requester) {
    T parsedRequest = parse(request, handler.requestType());
    Set<ConstraintViolation<T>> violations = validator.validate(parsedRequest);

    if (!violations.isEmpty()) {
      throw new ConstraintViolationException(violations);
    }

    UUID jobId = UUID.randomUUID();
    JobState state = JobState.inProgress(requester);

    submit(jobId, state, () -> run(jobId, state, handler, parsedRequest));

    log.info("Started job with id={} type={}", jobId, handler.jobType());

    return jobId;
  }

  private void submit(UUID jobId, JobState state, Runnable job) {
    try {
      jobStore.create(jobId, state);
      jobExecutor.execute(job);
    } catch (DataAccessException | TaskRejectedException ex) {
      discard(jobId);

      throw new JobUnavailableException(ex);
    }
  }

  private void discard(UUID jobId) {
    try {
      jobStore.delete(jobId);
    } catch (DataAccessException ex) {
      log.warn("Could not delete refused job with id={}", jobId, ex);
    }
  }

  private <T> T parse(Map<String, Object> request, Class<T> requestType) {
    try {
      return objectMapper.treeToValue(objectMapper.valueToTree(request), requestType);
    } catch (JacksonException ex) {
      throw new InvalidJobRequestException(ex);
    }
  }

  private <T> void run(UUID jobId, JobState state, JobHandler<T> handler, T request) {
    try {
      jobStore.complete(jobId, state, handler.produce(state.requester(), request));
    } catch (RuntimeException | Error ex) {
      log.error("Job with id={} failed", jobId, ex);

      markFailed(jobId, state);
    }
  }

  private void markFailed(UUID jobId, JobState state) {
    try {
      jobStore.fail(jobId, state);
    } catch (RuntimeException ex) {
      log.error("Could not mark job with id={} as failed", jobId, ex);
    }
  }
}
