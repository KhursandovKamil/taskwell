package com.taskwell.task.service;

import com.taskwell.common.jobs.JobFile;
import com.taskwell.common.jobs.JobHandler;
import com.taskwell.common.jobs.JobRequester;
import com.taskwell.task.dto.ChecklistItemTitleDTO;
import com.taskwell.task.dto.TaskExportRequestDTO;
import com.taskwell.task.entity.Task;
import com.taskwell.task.repository.ChecklistItemRepository;
import com.taskwell.task.repository.TaskRepository;
import jakarta.persistence.EntityManager;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class TaskExportService implements JobHandler<TaskExportRequestDTO> {

  private static final String JOB_TYPE = "export";
  private static final int BATCH_SIZE = 1000;
  private static final String CONTENT_TYPE = "text/csv;charset=UTF-8";
  private static final DateTimeFormatter FILENAME_TIMESTAMP =
      DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");
  private static final List<String> WHOLE_ACCOUNT_ROLES = List.of("OWNER", "ADMIN");
  private static final Sort EXPORT_ORDER =
      Sort.by(Sort.Order.desc("updatedOn"), Sort.Order.asc("id"));

  private final TaskRepository taskRepository;
  private final ChecklistItemRepository checklistItemRepository;
  private final EntityManager entityManager;

  @Override
  public String jobType() {
    return JOB_TYPE;
  }

  @Override
  public Class<TaskExportRequestDTO> requestType() {
    return TaskExportRequestDTO.class;
  }

  @Override
  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public JobFile produce(JobRequester requester, TaskExportRequestDTO request) {
    TaskCsvWriter csv = toCsv(toSpecification(requester, request));

    log.debug("Exporting {} tasks for accountId={}", csv.rowCount(), requester.accountId());

    return new JobFile(
        "taskwell-tasks-" + LocalDateTime.now().format(FILENAME_TIMESTAMP) + ".csv",
        CONTENT_TYPE,
        csv.content());
  }

  private TaskCsvWriter toCsv(Specification<Task> matching) {
    TaskCsvWriter csv = new TaskCsvWriter();
    List<Task> batch = readBatch(matching);

    appendAndRelease(csv, batch);

    while (batch.size() == BATCH_SIZE) {
      Task last = batch.getLast();

      batch =
          readBatch(
              matching.and(
                  TaskSpecifications.afterInExportOrder(last.getUpdatedOn(), last.getId())));
      appendAndRelease(csv, batch);
    }

    return csv;
  }

  private List<Task> readBatch(Specification<Task> spec) {
    return taskRepository.findBy(spec, query -> query.sortBy(EXPORT_ORDER).limit(BATCH_SIZE).all());
  }

  private void appendAndRelease(TaskCsvWriter csv, List<Task> batch) {
    csv.append(batch, findChecklistTitles(batch));
    entityManager.clear();
  }

  private Map<Long, List<String>> findChecklistTitles(List<Task> tasks) {
    List<Long> taskIds = tasks.stream().map(Task::getId).toList();

    return checklistItemRepository.findTitlesByTaskIds(taskIds).stream()
        .collect(
            Collectors.groupingBy(
                ChecklistItemTitleDTO::taskId,
                Collectors.mapping(ChecklistItemTitleDTO::title, Collectors.toList())));
  }

  private Specification<Task> toSpecification(
      JobRequester requester, TaskExportRequestDTO request) {
    Specification<Task> visible = visibleTo(requester);

    return switch (request.mode()) {
      case ALL -> visible;
      case FILTERED ->
          visible.and(
              TaskSpecifications.matchingFilter(
                  request.name(), request.status(), request.insertedOn()));
    };
  }

  private Specification<Task> visibleTo(JobRequester requester) {
    Specification<Task> account =
        TaskSpecifications.activeInAccount(Long.valueOf(requester.accountId()));

    if (WHOLE_ACCOUNT_ROLES.stream().anyMatch(role -> role.equals(requester.role()))) {
      return account;
    }

    return account.and(TaskSpecifications.assignedTo(Long.valueOf(requester.subjectId())));
  }
}
