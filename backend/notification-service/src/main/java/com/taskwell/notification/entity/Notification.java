package com.taskwell.notification.entity;

import com.taskwell.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "notifications")
public class Notification extends BaseEntity {

  @Column(name = "entity_type", nullable = false, length = 50)
  private String entityType;

  @Column(name = "entity_id", nullable = false)
  private Long entityId;

  @Column(name = "event_name", nullable = false, length = 15)
  private String eventName;

  @Column(name = "account_id", nullable = false)
  private Long accountId;

  @Column(name = "is_read", nullable = false)
  private boolean isRead;

  public Notification() {}

  public Notification(String entityType, Long entityId, String eventName, Long accountId) {
    this.entityType = entityType;
    this.entityId = entityId;
    this.eventName = eventName;
    this.accountId = accountId;
    this.isRead = false;
  }

  public Notification(String entityType, Long entityId, String eventName) {
    this.entityType = entityType;
    this.entityId = entityId;
    this.eventName = eventName;
    this.isRead = false;
  }

  public Notification(
      String entityType, Long entityId, String eventName, String title, String message) {
    this.entityType = entityType;
    this.entityId = entityId;
    this.eventName = eventName;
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

  public String getEventName() {
    return eventName;
  }

  public void setEventName(String eventName) {
    this.eventName = eventName;
  }

  public Long getAccountId() {
    return accountId;
  }

  public void setAccountId(Long accountId) {
    this.accountId = accountId;
  }
}
