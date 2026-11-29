package com.taskwell.taskservice.audit;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    boolean existsByMethodAndRequestUrl(String method, String requestUrl);

    List<AuditLog> findByRequestUrl(String requestUrl);
}
