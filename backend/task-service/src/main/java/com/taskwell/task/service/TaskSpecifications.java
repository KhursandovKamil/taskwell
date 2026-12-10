package com.taskwell.task.service;

import com.taskwell.task.entity.Task;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.springframework.data.jpa.domain.Specification;

final class TaskSpecifications {

  private TaskSpecifications() {}

  static Specification<Task> activeInAccount(Long accountId) {
    return (root, query, criteriaBuilder) ->
        criteriaBuilder.and(
            criteriaBuilder.isFalse(root.get("isDeleted")),
            criteriaBuilder.equal(root.get("accountId"), accountId));
  }

  static Specification<Task> assignedTo(Long assigneeId) {
    return (root, query, criteriaBuilder) ->
        criteriaBuilder.equal(root.get("assigneeId"), assigneeId);
  }

  static Specification<Task> afterInExportOrder(LocalDateTime updatedOn, Long id) {
    return (root, query, criteriaBuilder) ->
        criteriaBuilder.and(
            criteriaBuilder.lessThanOrEqualTo(root.get("updatedOn"), updatedOn),
            criteriaBuilder.or(
                criteriaBuilder.lessThan(root.get("updatedOn"), updatedOn),
                criteriaBuilder.greaterThan(root.get("id"), id)));
  }

  static Specification<Task> matchingFilter(String name, String status, LocalDate insertedOn) {
    Specification<Task> spec = Specification.unrestricted();

    if (name != null && !name.isBlank()) {
      String pattern = "%" + name.toLowerCase() + "%";

      spec =
          spec.and((root, query, criteriaBuilder) ->
              criteriaBuilder.like(criteriaBuilder.lower(root.get("name")), pattern));
    }

    if (status != null && !status.isBlank()) {
      spec =
          spec.and(
              (root, query, criteriaBuilder) -> criteriaBuilder.equal(root.get("status"), status));
    }

    if (insertedOn != null) {
      LocalDateTime start = insertedOn.atStartOfDay();
      LocalDateTime end = start.plusDays(1);

      spec =
          spec.and((root, query, criteriaBuilder) ->
              criteriaBuilder.between(root.get("insertedOn"), start, end));
    }

    return spec;
  }
}
