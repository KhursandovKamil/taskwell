package com.taskwell.userservice.service;

import com.taskwell.userservice.entity.Task;
import org.springframework.data.jpa.domain.Specification;

public class TaskSpecifications {

  private TaskSpecifications() {}

  public static Specification<Task> byAccountId(Long accountId) {
    return (root, query, criteriaBuilder) ->
        criteriaBuilder.equal(root.get("accountId"), accountId);
  }
}
