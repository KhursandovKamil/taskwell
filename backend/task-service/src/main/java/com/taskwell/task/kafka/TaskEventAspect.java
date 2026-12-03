package com.taskwell.task.kafka;

import com.taskwell.common.dto.NotificationEvent;
import com.taskwell.common.dto.TaskDTO;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Pointcut;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

/**
 * Controller-unaware AOP aspect that emits task CUD events to the Kafka
 * `notifications` topic.
 * Intercepts create/update/delete controller methods and publishes task.created
 * / task.updated /
 * task.deleted events transparently, with no per-endpoint instrumentation.
 */
@Aspect
@Component
public class TaskEventAspect {

    private final TaskEventProducer producer;

    public TaskEventAspect(TaskEventProducer producer) {
        this.producer = producer;
    }

    @Pointcut(
            "within(com.taskwell.task.controller..*) && @target(org.springframework.web.bind.annotation.RestController)")
    public void taskControllerMethods() {}

    @Pointcut("@annotation(org.springframework.web.bind.annotation.PostMapping)")
    public void createMethods() {}

    @Pointcut("@annotation(org.springframework.web.bind.annotation.PutMapping)")
    public void updateMethods() {}

    @Pointcut("@annotation(org.springframework.web.bind.annotation.DeleteMapping)")
    public void deleteMethods() {}

    @Around("taskControllerMethods() && createMethods()")
    public Object emitTaskCreated(ProceedingJoinPoint joinPoint) throws Throwable {
        Object result = joinPoint.proceed();

        if (isSuccess(result)) {
            TaskDTO taskDTO = extractTaskDto(result);

            if (taskDTO != null && taskDTO.id() != null) {
                NotificationEvent event =
                        new NotificationEvent(
                                "task",
                                taskDTO.id(),
                                taskDTO.name(),
                                taskDTO.description(),
                                "/api/tasks/" + taskDTO.id());

                producer.sendTaskCreated(event);
            }
        }

        return result;
    }

    @Around("taskControllerMethods() && updateMethods()")
    public Object emitTaskUpdated(ProceedingJoinPoint joinPoint) throws Throwable {
        Object result = joinPoint.proceed();

        if (isSuccess(result)) {
            TaskDTO taskDTO = extractTaskDto(result);

            if (taskDTO != null && taskDTO.id() != null) {
                NotificationEvent event =
                        new NotificationEvent(
                                "task",
                                taskDTO.id(),
                                taskDTO.name(),
                                taskDTO.description(),
                                "/api/tasks/" + taskDTO.id());

                producer.sendTaskUpdated(event);
            }
        }

        return result;
    }

    @Around("taskControllerMethods() && deleteMethods()")
    public Object emitTaskDeleted(ProceedingJoinPoint joinPoint) throws Throwable {
        Long taskId = extractTaskId(joinPoint.getArgs());
        Object result = joinPoint.proceed();

        if (taskId != null && isSuccess(result)) {
            NotificationEvent event =
                    new NotificationEvent("task", taskId, null, null, "/api/tasks/" + taskId);
            producer.sendTaskDeleted(event);
        }

        return result;
    }

    private boolean isSuccess(Object result) {
        if (result instanceof ResponseEntity<?> responseEntity) {
            var statusCode = responseEntity.getStatusCode();

            return statusCode != null && statusCode.is2xxSuccessful();
        }

        return false;
    }

    private TaskDTO extractTaskDto(Object result) {
        if (result instanceof ResponseEntity<?> responseEntity) {
            Object body = responseEntity.getBody();

            if (body instanceof TaskDTO taskDTO) {
                return taskDTO;
            }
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
