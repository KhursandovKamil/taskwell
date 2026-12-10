package com.taskwell.task.entity;

import com.taskwell.common.BaseEntity;
import com.taskwell.common.WhereNotDeleted;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "tasks",
    indexes =
        @Index(
            name = "idx_tasks_account_export_order",
            columnList = "account_id, updated_on DESC, id"))
@WhereNotDeleted
public class Task extends BaseEntity {

  @Column(name = "name", nullable = false, length = 255)
  private String name;

  @Column(name = "description", length = 1000)
  private String description;

  @Column(name = "status", nullable = false, length = 15)
  private String status;

  @Column(name = "account_id", nullable = false)
  private Long accountId;

  @Column(name = "assignee_id", nullable = false)
  private Long assigneeId;

  @Column(name = "is_deleted", nullable = false)
  private Boolean isDeleted = false;

  @OneToMany(mappedBy = "task", cascade = CascadeType.ALL, orphanRemoval = true)
  private List<ChecklistItem> checklistItems = new ArrayList<>();

  public Task() {}

  public String getName() {
    return name;
  }

  public void setName(String name) {
    this.name = name;
  }

  public String getDescription() {
    return description;
  }

  public void setDescription(String description) {
    this.description = description;
  }

  public String getStatus() {
    return status;
  }

  public void setStatus(String status) {
    this.status = status;
  }

  public Long getAccountId() {
    return accountId;
  }

  public void setAccountId(Long accountId) {
    this.accountId = accountId;
  }

  public Long getAssigneeId() {
    return assigneeId;
  }

  public void setAssigneeId(Long assigneeId) {
    this.assigneeId = assigneeId;
  }

  public Boolean getIsDeleted() {
    return isDeleted;
  }

  public void setIsDeleted(Boolean isDeleted) {
    this.isDeleted = isDeleted;
  }

  public List<ChecklistItem> getChecklistItems() {
    return checklistItems;
  }

  public void setChecklistItems(List<ChecklistItem> checklistItems) {
    this.checklistItems = checklistItems;
  }
}
