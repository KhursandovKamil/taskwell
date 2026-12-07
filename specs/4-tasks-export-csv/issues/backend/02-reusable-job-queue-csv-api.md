# 02: Reusable job queue + Export to CSV API

**What to build:** A general job-queue abstraction under `com.taskwell.task.queue` with three operations — start, status/result, artifact download — plus the task-export CSV flow. Starting an export returns a job id immediately while a background worker generates the CSV; polling reports `in_progress`/`done`/`failed`; a done job streams the CSV bytes as a downloadable `taskwell-tasks-<timestamp>.csv` file. CSV columns are `id, status, name, description, checklistItems, inserted_on, updated_on`, checklist items joined with `; `, rows ordered by `updated_on` descending.

**Blocked by:** backend 01 (job-queue infrastructure)

**Status:** ready-for-agent

- [ ] `ExportJobStatus` enum (`IN_PROGRESS`, `DONE`, `FAILED`) and records `ExportJob`, `ExportJobRequest`, `ExportJobStarted`, `ExportJobResponse`, `ExportJobResult`, `ExportResultData`
- [ ] Redis-backed `ExportJobRepository` storing `export:status:{jobId}` (JSON) and `export:csv:{jobId}` (raw bytes), both with 60s TTL
- [ ] `ExportJobService` creates job records, dispatches Kafka events, exposes status/result lookup, marks jobs done/failed
- [ ] `ExportJobProducer` sends `ExportJobStarted` to Kafka topic `task-export-jobs`
- [ ] `ExportJobConsumer` (group `task-export-worker`) generates the CSV from tasks via `TaskRepository`, stores bytes in Redis, marks done/failed
- [ ] `ExportController` exposes `POST /api/tasks/queue/download-csv` → `{ jobId }`, `GET /api/tasks/download-csv/{jobId}` → `{ jobId, status, data, error }`, `GET /api/tasks/download-csv/{jobId}/file` → `text/csv` attachment with timestamped filename
- [ ] MockMvc controller tests for all three endpoints
- [ ] Service/worker tests verifying CSV column order, `; ` checklist-item join, `updated_on` descending order, status transitions `in_progress` → `done`/`failed`, download bytes match stored bytes
