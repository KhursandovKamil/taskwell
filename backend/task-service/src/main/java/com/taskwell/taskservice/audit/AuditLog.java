package com.taskwell.taskservice.audit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/**
 * Audit log row for one API call.
 * Intentionally contains no response body column.
 */
@Entity
@Table(name = "audit_log")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "method", nullable = false)
    private String method;

    @Column(name = "request_url", nullable = false)
    private String requestUrl;

    @Column(name = "request_payload", length = 10000)
    private String requestPayload;

    @Column(name = "status", nullable = false)
    private Integer status;

    @Column(name = "inserted_on", nullable = false)
    private LocalDateTime insertedOn;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getMethod() {
        return method;
    }

    public void setMethod(String method) {
        this.method = method;
    }

    public String getRequestUrl() {
        return requestUrl;
    }

    public void setRequestUrl(String requestUrl) {
        this.requestUrl = requestUrl;
    }

    public String getRequestPayload() {
        return requestPayload;
    }

    public void setRequestPayload(String requestPayload) {
        this.requestPayload = requestPayload;
    }

    public Integer getStatus() {
        return status;
    }

    public void setStatus(Integer status) {
        this.status = status;
    }

    public LocalDateTime getInsertedOn() {
        return insertedOn;
    }

    public void setInsertedOn(LocalDateTime insertedOn) {
        this.insertedOn = insertedOn;
    }
}
