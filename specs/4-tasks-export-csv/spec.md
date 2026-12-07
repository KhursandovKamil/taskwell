## Problem Statement

Users can create, view, update, delete, and filter **Task**s through the web interface, but they have no way to take their data out of the application. There is no export action, so a user who wants to back up their **Task**s, analyse them in a spreadsheet, or migrate them to another tool must copy rows by hand. When the task list is large, or when the user wants only the **Task**s currently matching their **Filter**, this becomes impossible.

Generating a CSV of every **Task** (including its **Checklist item**s) can be expensive for large datasets, so it must not block the request that starts it. The user needs an asynchronous export that reports progress and finally delivers a downloadable file, with clear feedback while it runs and a clear error if it fails.

## Solution

Add an asynchronous "Export to CSV" capability to the task list.

In the tasks table header, next to the existing "Advanced filter" button, add an **Export** dropdown (with an export icon) offering two choices: **All data** (every **Task**, ignoring the current **Filter**) and **Filtered data** (only **Task**s matching the current **Filter**). Both export all matching rows, never just the current **Page**.

Exporting is a two-step queue flow:

1. Choosing an export option calls a start endpoint that returns a job id (a UUID) immediately — CSV generation runs in the background on a worker.
2. The frontend polls a single status/result endpoint for that job id every 2 seconds (with backoff after repeated failures) until the job is `done` or `failed`. While polling, the Export dropdown is disabled and shows a small spinner.
3. When the job is `done`, the status/result response includes a URL pointing at the prepared CSV; the frontend triggers the browser download. When the job is `failed`, the user sees "Some error occurred, please try again later".

The backend queue mechanism is built as a **general, reusable job queue** (Kafka for dispatch, Redis per service for job state and result artifacts with a short TTL) so that future heavy operations — e.g. `upload-csv` to import tasks, or `download-csv` for a future users module — can reuse the same core without re-inventing it.

The CSV has the columns `id, status, name, description, checklistItems, inserted_on, updated_on`, ordered by `updated_on` descending. **Checklist item**s are joined with `; ` inside the single `checklistItems` cell. The file is named `taskwell-tasks-<YYYYMMDD-HHMMSS>.csv`.

## User Stories

1. As a user, I want to see an **Export** dropdown in the tasks table header next to **Advanced filter**, so that I can start exporting my tasks without leaving the list.
2. As a user, I want the Export dropdown to show an export icon, so that I can recognise it at a glance.
3. As a user, I want the Export dropdown to offer **All data** and **Filtered data** choices, so that I can control whether my current filter applies.
4. As a user, I want **All data** to export every **Task** regardless of my current filter, so that I always get a complete backup.
5. As a user, I want **Filtered data** to export only the **Task**s matching my current filter (name substring, status, created-on date), so that I get exactly the slice I am looking at.
6. As a user, I want both export modes to include all matching rows and ignore pagination, so that I never receive just the current **Page**.
7. As a user, I want the CSV to contain the columns id, status, name, description, checklistItems, inserted_on and updated_on, so that a complete, importable record of each task is preserved.
8. As a user, I want a task's **Checklist item**s joined with `; ` inside a single `checklistItems` column, so that the file stays one row per task and remains easy to read.
9. As a user, I want rows ordered by `updated_on` descending, so that the most recently changed tasks appear first.
10. As a user, I want the exported file named `taskwell-tasks-<YYYYMMDD-HHMMSS>.csv`, so that exports are unique and it is obvious when each was generated.
11. As a user, I want the start request to return a job id immediately, so that the UI never blocks while a large CSV is generated.
12. As a user, I want a spinner to appear on the Export control while the job is running, so that I know my request is being processed.
13. As a user, I want the Export control to be disabled while a job is running, so that I cannot accidentally launch duplicate exports.
14. As a user, I want the frontend to poll the job status automatically, so that I do not have to refresh the page to learn when the file is ready.
15. As a user, I want the poll interval to be about 2 seconds, so that the download appears promptly once ready without hammering the backend.
16. As a user, I want polling to back off after repeated failures, so that a stalled backend is not overwhelmed.
17. As a user, I want the CSV to download automatically once the job is `done`, so that I do not need to click a second time.
18. As a user, I want to see "Some error occurred, please try again later" when a job fails, so that I understand the outcome and can retry.
19. As a user, I want the export to work for the current filter even when a filter is active, so that exporting respects what I am viewing.
20. As a user, I want the export UI to return to its normal state after success or failure, so that I can start another export.
21. As a developer, I want a reusable backend job-queue abstraction (start / status-result / artifact-download), so that future heavy operations such as CSV upload or a users-module export can reuse it.
22. As a developer, I want job state and result artifacts to live in Redis with a short TTL, so that ephemeral export data cleans itself up automatically.
23. As a developer, I want dispatch through a single shared Kafka broker with service-scoped topics, so that adding a new exporting service needs only a new topic and consumer group.
24. As a developer, I want a reusable frontend `queue` module, so that a future users export can reuse the same polling and download logic.
25. As a developer, I want a shared `Spinner` component in the design-system package with an optional `small` variant, so that loading states are consistent across the app.

## Implementation Decisions

### Backend — reusable job queue

- **New general job-queue abstraction** (not task-specific), designed around three operations: *start* (enqueue a job, return a job id), *status/result* (report `in_progress` / `done` / `failed` plus optional result data), and *artifact download* (stream a produced file). It must be extensible by job type so that future `upload-csv` and future services (users) can plug in without changing the core.
- **Job id**: a UUID v4 string, generated by the start endpoint and returned to the client.
- **Job dispatch**: publish a `ExportJobStarted`-style event to Kafka; a worker (Kafka consumer) generates the CSV in the background. The start request must return as fast as possible — it performs no CSV work itself.
- **Kafka**: single shared broker across all services; **service-scoped topics** (e.g. `task-export-jobs`) rather than one generic topic, so consumer groups map one-to-one to services and future services add a new topic. Kafka cleanup is implicit: the job message is consumed once and offsets committed; no explicit purge is required.
- **Redis (per service)**: the tasks service gets its own Redis instance; a future users service would get its own. Redis stores (a) the job status record and (b) the generated CSV bytes, both keyed by the job id, both with a **short TTL (about 1 minute)**. When the TTL expires, the ephemeral export artifacts disappear automatically.
- **CSV result delivery**: the worker stores the prepared CSV bytes in Redis; the artifact-download endpoint streams those bytes with `Content-Disposition: attachment` and the timestamped filename. No large payload is returned by the status/result endpoint.
- **CSV content**: columns `id, status, name, description, checklistItems, inserted_on, updated_on`; **Checklist item**s joined with `; ` in a single cell; rows ordered by `updated_on` descending. The "inserted_on" the requester mentioned corresponds to the entity's existing `inserted_on` column — the spec uses `inserted_on`.
- **Filtering**: **Filtered data** reuses the same filter semantics as the task list endpoint (name substring, status, created-on date). **All data** applies no filter. Neither applies pagination.
- **Infrastructure additions**: added Redis to `docker-compose.yml` (per-service instance `redis-taskwell-tasks` on port 6379) and the Spring Boot Redis starter to the task-service POM; added the Kafka topic `task-export-jobs` for export jobs. The existing notification-service Kafka usage is unchanged.

### Backend — API contract (task service)

- `POST /api/tasks/queue/download-csv` — starts an export job. Body carries the mode (`ALL` or `FILTERED`) and optional filter values. Returns the job id immediately (`{ jobId }`). CSV generation runs in the background.
- `GET /api/tasks/download-csv/{jobId}` — the single status/result endpoint the frontend polls. Returns `{ jobId, status, data, error }` where `status` is `in_progress` | `done` | `failed`; `data` is `null` for `in_progress`/`failed` and `{ csvUrl: "..." }` for `done`. On `failed`, `error` carries a message.
- `GET /api/tasks/download-csv/{jobId}/file` — streams the generated CSV bytes with `Content-Disposition: attachment` and filename `taskwell-tasks-<timestamp>.csv`.
- **Future (not built now, but the abstraction must allow it)**: `POST /api/tasks/queue/upload-csv`, `POST /api/users/queue/download-csv`, and their corresponding status/result endpoints.

### Backend — domain classes (task-service, `com.taskwell.task.queue`)

- `ExportJobStatus` enum: `IN_PROGRESS`, `DONE`, `FAILED`
- `ExportJob` record: jobId, status, type, mode, filters, insertedOn, csvBytes, error, csvUrl
- `ExportJobRequest` record: mode, name, status, insertedOn
- `ExportJobStarted` record: jobId, type, mode, filters, requestedAt
- `ExportJobResponse` record: jobId
- `ExportJobResult` record: jobId, status, data, error
- `ExportResultData` record: csvUrl
- `ExportJobRepository`: Redis-backed, two keys per job — `export:status:{jobId}` (JSON) and `export:csv:{jobId}` (raw bytes), both with 60s TTL
- `ExportJobService`: creates job record in Redis, dispatches Kafka event, exposes status/result lookup, marks done/failed
- `ExportJobProducer`: sends `ExportJobStarted` to Kafka topic `task-export-jobs`
- `ExportJobConsumer`: Kafka listener on `task-export-jobs` group `task-export-worker`, queries tasks via `TaskRepository`, generates CSV, stores in Redis, marks done/failed
- `ExportController`: three endpoints listed above

### Frontend — reusable queue module (`modules/queue/`)

- **New top-level `modules/queue/`** package under app source (sibling of `tasks`, `notifications`), reusable by future modules.
- `_types/export.ts`: `ExportJobResult`, `ExportJobRequest`, `UseExportTasksReturn`
- `_api/export.ts`: `startExport(request)` → jobId; `getExportStatus(jobId)` → `ExportJobResult`; `downloadExportCsv(jobId)` → `Blob`
- `_hooks/useExportTasks.ts`: hook returning `{ isLoading, error, data, startExport, reset }`; polls status every 2s with exponential backoff after 3 consecutive failures (2s → 4s → 8s); triggers browser download on success via `csvUrl`
- `index.ts`: barrel re-exporting hook and types

### Frontend — tasks UI (`TasksTable.tsx`)

- Export dropdown added in table header next to **Advanced filter**, with export icon (`download`). Two items: **All data** and **Filtered data**.
- While exporting, dropdown trigger is disabled and shows `<Spinner small />`.
- Uses `useExportTasks` from `@modules/queue`; passes current filter values for **Filtered data** mode.
- Export error displayed in an alert banner with a "Dismiss" button.
- `Spinner` imported from `@taskwell/ui` (design-system).

### Design-system (`@taskwell/ui`)

- New **`Spinner`** component wrapping react-bootstrap `Spinner`, with optional `small` boolean prop. Default size is medium (`small = false`); the export UI uses the small variant.
- Exported from `src/index.ts` alongside existing components.

### Infrastructure

- `docker-compose.yml`: added `redis-taskwell-tasks` service (`redis:7-alpine`, port 6379); task-service depends on it and sets `SPRING_DATA_REDIS_HOST/PORT`.
- `task-service/application.yaml`: added `spring.data.redis.host=localhost`, `spring.data.redis.port=6379`; Kafka config now includes consumer deserializers and trusted packages for `com.taskwell.task.queue`.
- `task-service/pom.xml`: added `spring-boot-starter-data-redis`.

## Testing Decisions

A good test asserts **external behavior** (observable outputs and interactions), not implementation details such as private helper names or internal state shape. Prefer existing seams; no new seams beyond the ones listed below.

- **Backend controller seam** (MockMvc): the start endpoint returns a job id immediately without performing CSV work; the status/result endpoint returns the documented `{ jobId, status, data }` shape for each state; the file endpoint streams `text/csv` with `Content-Disposition: attachment` and the timestamped filename. Prior art: the existing `TaskControllerTest`.
- **Backend service/worker seam**: with Redis mocked (or an embedded Redis) and the Kafka template mocked, verify the worker produces CSV rows in the correct column order, joins checklist items with `; `, and orders by `updated_on` descending; verify status transitions `in_progress` → `done` / `failed`; verify the download bytes match what was stored. Prior art: the existing `TaskServiceTest` and `TaskRepositoryTest`.
- **Frontend queue module seam**: with the network layer mocked, verify the hook starts a job, polls until `done`/`failed`, applies backoff after consecutive failures, triggers a download on `done`, and exposes an error on `failed`. Prior art: the existing tasks saga/slice tests and `runSaga`-based saga tests.
- **Frontend tasks UI seam** (React Testing Library): the Export dropdown renders next to Advanced filter; choosing **All data** vs **Filtered data** passes the right mode/filter payload; the control is disabled with a spinner while running; a failed job shows the error message; a successful job triggers the download. Prior art: the existing `TasksTable.test.tsx`.
- **Design-system Spinner**: renders at default medium size and at small size when `small` is set.

## Out of Scope

- Real authentication/authorization for export endpoints (the current iteration has no auth on task endpoints).
- CSV **import/upload** (`upload-csv`) — the queue abstraction must support it later, but it is not built here.
- A users module and its exports — only the reuse path is designed, not implemented.
- Server-side streaming of CSV directly to the response (the design uses a background job + stored artifact instead).
- Configurable/custom poll schedules beyond the fixed 2s-with-backoff behavior.
- WebSocket/push delivery of export progress (polling only).
- Progress percentage reporting during generation (status is coarse: in_progress/done/failed).
- Object storage / S3 for artifacts (Redis-backed artifacts only for now).
- Localisation of CSV headers or error messages.

## Further Notes

- The requester wrote the columns as "inserted_on"; the entity's actual column is `inserted_on` (field `insertedOn`). This spec standardises on `inserted_on`.
- Adding Redis is a new infrastructure dependency; it is intentionally per-service so each service owns its job state and artifacts with independent lifecycles.
- The Kafka broker stays shared and single; only topics become service-scoped.
- The frontend `queue` module is deliberately decoupled from tasks so a future users export (and a future CSV upload) can reuse it unchanged.
- Implementation is complete: backend compiles (`mvn compile -f task-service/pom.xml`), all existing task-service tests pass, and frontend typechecks (`tsc --noEmit` passes for both `@taskwell/ui` and `@taskwell/app`).
