package com.taskwell.task.kafka;

import com.taskwell.common.dto.NotificationCreateDTO;
import com.taskwell.common.dto.TaskDTO;
import com.taskwell.common.security.AccountContext;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Slf4j
@Aspect
@Component
public class TaskEventAspect {

  private static final String TASK_ENTITY = "task";

  private final TaskEventProducer producer;

  public TaskEventAspect(TaskEventProducer producer) {
    this.producer = producer;
  }

  @Around("@annotation(emitsTaskEvent)")
  public Object emitTaskEvent(ProceedingJoinPoint joinPoint, EmitsTaskEvent emitsTaskEvent)
      throws Throwable {
    TaskEventType eventType = emitsTaskEvent.value();

    // For DELETE the id is only available from the arguments, so capture it before
    // proceeding
    Long taskIdFromArgs =
        eventType == TaskEventType.DELETED ? extractTaskId(joinPoint.getArgs()) : null;

    Object result = joinPoint.proceed();

    if (!isSuccess(result)) {
      return result;
    }

    try {
      publish(eventType, result, taskIdFromArgs);
    } catch (Exception e) {
      // Notification failures must not break the API response
      log.error("Failed to publish task event {}", eventType, e);
    }

    return result;
  }

  private void publish(TaskEventType eventType, Object result, Long taskIdFromArgs) {
    Long accountId = currentAccountId();
    if (accountId == null) {
      log.warn("No account in auth context; skipping task event {}", eventType);
      return;
    }
    switch (eventType) {
      case CREATED -> {
        NotificationCreateDTO event =
            buildNotificationCreateDtoFromResult(result, "created", accountId);
        if (event != null) {
          this.producer.sendTaskCreated(event);
        }
      }
      case UPDATED -> {
        NotificationCreateDTO event =
            buildNotificationCreateDtoFromResult(result, "updated", accountId);
        if (event != null) {
          this.producer.sendTaskUpdated(event);
        }
      }
      case DELETED -> {
        if (taskIdFromArgs != null) {
          this.producer.sendTaskDeleted(
              new NotificationCreateDTO(TASK_ENTITY, taskIdFromArgs, "deleted", accountId));
        }
      }
    }
  }

  private NotificationCreateDTO buildNotificationCreateDtoFromResult(
      Object result, String eventName, Long accountId) {
    TaskDTO taskDTO = extractTaskDto(result);

    if (taskDTO == null || taskDTO.id() == null) {
      return null;
    }

    return new NotificationCreateDTO(TASK_ENTITY, taskDTO.id(), eventName, accountId);
  }

  private Long currentAccountId() {
    String accountId = AccountContext.getAccountIdOrNull();
    if (accountId == null) {
      return null;
    }
    try {
      return Long.valueOf(accountId);
    } catch (NumberFormatException e) {
      return null;
    }
  }

  private boolean isSuccess(Object result) {
    if (result instanceof ResponseEntity<?> responseEntity) {
      return responseEntity.getStatusCode().is2xxSuccessful();
    }

    return false;
  }

  private TaskDTO extractTaskDto(Object result) {
    if (result instanceof ResponseEntity<?> responseEntity
        && responseEntity.getBody() instanceof TaskDTO taskDTO) {
      return taskDTO;
    }

    return null;
  }

  private Long extractTaskId(Object[] args) {
    for (Object arg : args) {
      if (arg instanceof Long id) {
        return id;
      }
    }

    return null;
  }
}
