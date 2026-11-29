package com.taskwell.common.dto;

import java.time.LocalDateTime;

/**
 * Shared checklist item representation, nested inside TaskDTO.
 * Follows the XxxDTO naming convention.
 */
public class ChecklistItemDTO {

    private Long id;
    private String title;
    private boolean isCompleted;
    private LocalDateTime createdOn;
    private LocalDateTime updatedOn;

    public ChecklistItemDTO() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public boolean isCompleted() {
        return isCompleted;
    }

    public void setCompleted(boolean completed) {
        this.isCompleted = completed;
    }

    public LocalDateTime getCreatedOn() {
        return createdOn;
    }

    public void setCreatedOn(LocalDateTime createdOn) {
        this.createdOn = createdOn;
    }

    public LocalDateTime getUpdatedOn() {
        return updatedOn;
    }

    public void setUpdatedOn(LocalDateTime updatedOn) {
        this.updatedOn = updatedOn;
    }
}
