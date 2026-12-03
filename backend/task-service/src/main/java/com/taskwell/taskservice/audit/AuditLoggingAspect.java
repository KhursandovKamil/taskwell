package com.taskwell.taskservice.audit;

import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.security.Principal;
import java.util.ArrayList;
import java.util.List;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Pointcut;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import tools.jackson.databind.ObjectMapper;

/**
 * Global, controller-unaware audit logging aspect.
 * Intercepts every controller method in task-service and writes one audit_log
 * row per call:
 * method, request URL, request payload, status, inserted_on. The response body
 * is never logged.
 */
@Aspect
@Component
public class AuditLoggingAspect {

    private final ObjectMapper objectMapper;
    private final AuditLoggingService auditLoggingService;

    public AuditLoggingAspect(ObjectMapper objectMapper, AuditLoggingService auditLoggingService) {
        this.objectMapper = objectMapper;
        this.auditLoggingService = auditLoggingService;
    }

    @Pointcut(
            "(within(com.taskwell.taskservice..*) || within(com.taskwell.task..*)) && "
                    + "@target(org.springframework.web.bind.annotation.RestController)")
    public void taskServiceRestControllers() {}

    @Around("taskServiceRestControllers()")
    public Object logApiCall(ProceedingJoinPoint joinPoint) throws Throwable {
        ServletRequestAttributes attributes =
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        HttpServletRequest request = attributes != null ? attributes.getRequest() : null;
        HttpServletResponse response = attributes != null ? attributes.getResponse() : null;

        String method = request != null ? request.getMethod() : "UNKNOWN";
        String requestUrl = request != null ? request.getRequestURI() : "";
        String requestPayload = extractPayload(joinPoint.getArgs());

        try {
            return joinPoint.proceed();
        } finally {
            int status = response != null ? response.getStatus() : 0;
            auditLoggingService.logAuditEntry(method, requestUrl, requestPayload, status);
        }
    }

    private String extractPayload(Object[] args) {
        List<Object> safeArgs = new ArrayList<>();

        for (Object arg : args) {
            if (arg == null) {
                continue;
            }

            if (arg instanceof ServletRequest
                    || arg instanceof ServletResponse
                    || arg instanceof Principal) {
                continue;
            }

            safeArgs.add(arg);
        }

        try {
            return objectMapper.writeValueAsString(safeArgs);
        } catch (Exception e) {
            return "payload-unavailable";
        }
    }
}
