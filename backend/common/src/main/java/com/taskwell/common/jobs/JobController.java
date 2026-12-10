package com.taskwell.common.jobs;

import com.taskwell.common.security.AccountContext;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("${jobs.base-path}")
@ConditionalOnBean(annotation = EnableJobs.class)
public class JobController {

  private final JobService jobService;
  private final String basePath;

  public JobController(JobService jobService, @Value("${jobs.base-path}") String basePath) {
    this.jobService = jobService;
    this.basePath = basePath;
  }

  @PostMapping("/{jobType}")
  public ResponseEntity<JobStartDTO> start(
      @PathVariable String jobType, @RequestBody Map<String, Object> request) {
    return jobService
        .start(jobType, request, currentRequester())
        .map(jobId -> ResponseEntity.accepted().body(new JobStartDTO(jobId)))
        .orElse(ResponseEntity.notFound().build());
  }

  @GetMapping("/{jobId}")
  public ResponseEntity<JobStatusDTO> findStatus(@PathVariable UUID jobId) {
    log.debug("Fetching job with id={}", jobId);

    return jobService
        .find(jobId, currentRequester())
        .map(state -> ResponseEntity.ok(toStatusDTO(jobId, state)))
        .orElse(ResponseEntity.notFound().build());
  }

  @GetMapping("/{jobId}/file")
  public ResponseEntity<byte[]> findFile(@PathVariable UUID jobId) {
    log.debug("Fetching file of job with id={}", jobId);

    return jobService
        .findFile(jobId, currentRequester())
        .map(this::toDownload)
        .orElse(ResponseEntity.notFound().build());
  }

  private JobStatusDTO toStatusDTO(UUID jobId, JobState state) {
    JobResultDTO data =
        state.status() == JobStatus.DONE
            ? new JobResultDTO(basePath + "/" + jobId + "/file")
            : null;

    return new JobStatusDTO(jobId, state.status(), data, null);
  }

  private ResponseEntity<byte[]> toDownload(JobFile file) {
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(file.contentType()))
        .header(
            HttpHeaders.CONTENT_DISPOSITION,
            ContentDisposition.attachment().filename(file.filename()).build().toString())
        .body(file.content().getBytes(StandardCharsets.UTF_8));
  }

  private JobRequester currentRequester() {
    return new JobRequester(
        AccountContext.getAccountIdOrNull(),
        AccountContext.getSubjectIdOrNull(),
        AccountContext.getRoleOrNull());
  }
}
