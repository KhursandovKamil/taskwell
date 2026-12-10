package com.taskwell.common.jobs;

import java.util.UUID;

public record JobStatusDTO(UUID jobId, JobStatus status, JobResultDTO data, String error) {}
