package com.taskwell.taskservice.audit;

import java.time.LocalDateTime;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditLoggingService {

    private final AuditLogRepository auditLogRepository;

    public AuditLoggingService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logAuditEntry(String method, String requestUrl, String requestPayload, int status) {
        AuditLog entry = new AuditLog();

        entry.setMethod(method);
        entry.setRequestUrl(requestUrl);
        entry.setRequestPayload(requestPayload);
        entry.setStatus(status);
        entry.setInsertedOn(LocalDateTime.now());

        auditLogRepository.save(entry);
    }
}
