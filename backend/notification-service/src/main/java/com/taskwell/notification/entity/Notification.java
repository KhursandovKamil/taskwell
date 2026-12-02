package com.taskwell.notification.entity;

import com.taskwell.common.BaseEntity;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "notifications")
@AttributeOverrides({
    @AttributeOverride(
            name = "createdOn",
            column = @Column(name = "inserted_on", nullable = false, updatable = false)),
    @AttributeOverride(name = "updatedOn", column = @Column(name = "updated_on", nullable = false))
})
public class Notification extends BaseEntity {

    @Column(name = "entity_type", nullable = false, length = 50)
    private String entityType;

    @Column(name = "entity_id", nullable = false)
    private Long entityId;

    @Column(name = "is_read", nullable = false)
    private boolean isRead;

    @Column(name = "title", nullable = false, length = 255)
    private String title;

    @Column(name = "message", length = 1000)
    private String message;

    @Column(name = "url", length = 1000)
    private String url;

    public Notification() {}

    public Notification(
            String entityType, Long entityId, String title, String message, String url) {
        this.entityType = entityType;
        this.entityId = entityId;
        this.title = title;
        this.message = message;
        this.url = url;
        this.isRead = false;
    }

    public String getEntityType() {
        return entityType;
    }

    public void setEntityType(String entityType) {
        this.entityType = entityType;
    }

    public Long getEntityId() {
        return entityId;
    }

    public void setEntityId(Long entityId) {
        this.entityId = entityId;
    }

    public boolean isRead() {
        return isRead;
    }

    public void setRead(boolean read) {
        isRead = read;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }
}
