package com.taskwell.task.service;

import com.taskwell.common.jobs.JobFile;
import com.taskwell.common.jobs.JobHandler;
import com.taskwell.common.jobs.JobRequester;
import com.taskwell.task.dto.TaskExportRequestDTO;
import com.taskwell.task.entity.Task;
import com.taskwell.task.repository.TaskRepository;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class TaskExportService implements JobHandler<TaskExportRequestDTO> {

  private static final String JOB_TYPE = "export";
  private static final String CONTENT_TYPE = "text/csv;charset=UTF-8";
  private static final DateTimeFormatter FILENAME_TIMESTAMP =
      DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");

  private final TaskRepository taskRepository;

  @Override
  public String jobType() {
    return JOB_TYPE;
  }

  @Override
  public Class<TaskExportRequestDTO> requestType() {
    return TaskExportRequestDTO.class;
  }

  @Override
  @Transactional(readOnly = true)
  public JobFile produce(JobRequester requester, TaskExportRequestDTO request) {
    List<Task> tasks =
        taskRepository.findByAccountIdAndIsDeletedFalseOrderByUpdatedOnDescIdAsc(
            Long.valueOf(requester.accountId()));

    log.debug("Exporting {} tasks for accountId={}", tasks.size(), requester.accountId());

    return new JobFile(
        "taskwell-tasks-" + LocalDateTime.now().format(FILENAME_TIMESTAMP) + ".csv",
        CONTENT_TYPE,
        TaskCsvWriter.write(tasks));
  }
}
