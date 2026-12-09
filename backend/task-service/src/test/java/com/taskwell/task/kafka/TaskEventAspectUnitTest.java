package com.taskwell.task.kafka;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskwell.common.dto.NotificationCreateDTO;
import com.taskwell.common.dto.TaskDTO;
import com.taskwell.common.security.AccountContext;
import org.aspectj.lang.ProceedingJoinPoint;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class TaskEventAspectUnitTest {

  private TaskEventProducer producer;
  private TaskEventAspect aspect;
  private ProceedingJoinPoint joinPoint;
  private EmitsTaskEvent created;
  private EmitsTaskEvent updated;
  private EmitsTaskEvent deleted;

  @BeforeEach
  void setUp() {
    producer = mock(TaskEventProducer.class);
    aspect = new TaskEventAspect(producer);
    joinPoint = mock(ProceedingJoinPoint.class);
    created = annotation(TaskEventType.CREATED);
    updated = annotation(TaskEventType.UPDATED);
    deleted = annotation(TaskEventType.DELETED);
    AccountContext.set("42", "7", "OWNER", "USER");
  }

  @AfterEach
  void tearDown() {
    AccountContext.clear();
  }

  @Test
  void createdEventCarriesAccountIdFromAuthContext() throws Throwable {
    when(joinPoint.proceed()).thenReturn(ResponseEntity.status(HttpStatus.CREATED).body(task(5L)));

    aspect.emitTaskEvent(joinPoint, created);

    ArgumentCaptor<NotificationCreateDTO> captor =
        ArgumentCaptor.forClass(NotificationCreateDTO.class);
    verify(producer).sendTaskCreated(captor.capture());
    assertThat(captor.getValue()).isEqualTo(new NotificationCreateDTO("task", 5L, "created", 42L));
  }

  @Test
  void updatedEventCarriesAccountIdFromAuthContext() throws Throwable {
    when(joinPoint.proceed()).thenReturn(ResponseEntity.ok(task(5L)));

    aspect.emitTaskEvent(joinPoint, updated);

    ArgumentCaptor<NotificationCreateDTO> captor =
        ArgumentCaptor.forClass(NotificationCreateDTO.class);
    verify(producer).sendTaskUpdated(captor.capture());
    assertThat(captor.getValue()).isEqualTo(new NotificationCreateDTO("task", 5L, "updated", 42L));
  }

  @Test
  void deletedEventCarriesAccountIdFromAuthContext() throws Throwable {
    when(joinPoint.getArgs()).thenReturn(new Object[] {5L});
    when(joinPoint.proceed()).thenReturn(ResponseEntity.noContent().build());

    aspect.emitTaskEvent(joinPoint, deleted);

    ArgumentCaptor<NotificationCreateDTO> captor =
        ArgumentCaptor.forClass(NotificationCreateDTO.class);
    verify(producer).sendTaskDeleted(captor.capture());
    assertThat(captor.getValue()).isEqualTo(new NotificationCreateDTO("task", 5L, "deleted", 42L));
  }

  @Test
  void eventIsSkippedWhenNoAccountInContext() throws Throwable {
    AccountContext.clear();
    when(joinPoint.proceed()).thenReturn(ResponseEntity.ok(task(5L)));

    aspect.emitTaskEvent(joinPoint, updated);

    verify(producer, never()).sendTaskUpdated(any());
  }

  @Test
  void eventIsSkippedWhenAccountIdIsNotNumeric() throws Throwable {
    AccountContext.set("abc", "7", "OWNER", "USER");
    when(joinPoint.proceed()).thenReturn(ResponseEntity.ok(task(5L)));

    aspect.emitTaskEvent(joinPoint, updated);

    verify(producer, never()).sendTaskUpdated(any());
  }

  @Test
  void failedResponseEmitsNothing() throws Throwable {
    when(joinPoint.proceed()).thenReturn(ResponseEntity.notFound().build());

    aspect.emitTaskEvent(joinPoint, updated);

    verify(producer, never()).sendTaskUpdated(any());
  }

  private static EmitsTaskEvent annotation(TaskEventType type) {
    EmitsTaskEvent annotation = mock(EmitsTaskEvent.class);
    when(annotation.value()).thenReturn(type);
    return annotation;
  }

  private static TaskDTO task(Long id) {
    return new TaskDTO(id, "n", "d", "TODO", 42L, null, null, null, null);
  }
}
