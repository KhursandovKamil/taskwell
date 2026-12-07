package com.taskwell.common;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import java.time.LocalDateTime;

@MappedSuperclass
public abstract class BaseEntity {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "inserted_on", nullable = false, updatable = false)
  private LocalDateTime insertedOn;

  @Column(name = "updated_on", nullable = false)
  private LocalDateTime updatedOn;

  public Long getId() {
    return id;
  }

  public void setId(Long id) {
    this.id = id;
  }

  public LocalDateTime getInsertedOn() {
    return insertedOn;
  }

  public void setCreatedOn(LocalDateTime insertedOn) {
    this.insertedOn = insertedOn;
  }

  public LocalDateTime getUpdatedOn() {
    return updatedOn;
  }

  public void setUpdatedOn(LocalDateTime updatedOn) {
    this.updatedOn = updatedOn;
  }

  @PrePersist
  protected void onCreate() {
    insertedOn = LocalDateTime.now();
    updatedOn = insertedOn;
  }

  @PreUpdate
  protected void onUpdate() {
    updatedOn = LocalDateTime.now();
  }
}
