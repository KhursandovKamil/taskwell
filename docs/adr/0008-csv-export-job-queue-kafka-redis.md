# CSV export job queue with Kafka and Redis

> **Status:** Superseded by [ADR 0016](0016-export-jobs-run-on-a-thread-pool-in-task-service.md).

CSV export of tasks can be expensive for large datasets and must not block the requesting client. A general, reusable job-queue abstraction supports three operations: start (enqueue a job, return a job id), status/result (`in_progress` / `done` / `failed`), and artifact download (stream the produced file). Job dispatch happens through a single shared Kafka broker with service-scoped topics; job state and generated CSV artifacts live in Redis (one instance per service) with a short TTL (about 1 minute). A worker consumes the Kafka event, generates the CSV, stores it in Redis, and marks the job done or failed.

We chose a background job queue over synchronous CSV generation because a large export would block the HTTP request and risk timeouts. The trade-off is added infrastructure (Kafka topic, Redis instance per service, worker consumer, nightly/TTL cleanup) and eventual consistency (the client polls for completion instead of receiving the file inline). This is hard to reverse because clients depend on the start/poll/download flow, and surprising because a reader might expect the export endpoint to return the CSV directly.

## Considered options

- **Synchronous CSV generation (stream directly to response)**: simplest, no infrastructure, but blocks the request until generation finishes and risks timeouts for large datasets.
- **Background job queue with Kafka + Redis (chosen)**: non-blocking, reusable by future job types (e.g. CSV upload, users export), but requires polling, TTL cleanup, and per-service Redis.

## Consequences

- The client receives a job id immediately and polls every ~2 seconds until the job completes.
- Generated CSV bytes and job status live in Redis with a short TTL and expire automatically.
- Future job types (e.g. `upload-csv`, users-module export) can reuse the same abstraction with a new topic and consumer group.
- The shared Kafka broker remains single; only topics become service-scoped.
