# 01: Export all of an account's tasks over HTTP

**What to build:** A caller starts an `ALL` **Export** of **Task**s, polls the **Job** until it is `done` and downloads a CSV of every **Task** in the account. The job mechanism (state, thread pool queue, status lookup, requester-only access, file storage and expiry) lives in `common` and knows nothing about tasks; `task-service` opts in and supplies only how to produce its file. See the spec's "Shared job mechanism", "API contract" and "CSV production" sections.

Role scoping for `USER` and the `FILTERED` mode belong to backend 02; this ticket only needs to be correct for an **Account** and an `ADMIN`.

**Blocked by:** None (can start immediately)

**Status:** Implemented

- [x] Start, status and file endpoints behave as in the spec's API contract, including `202` with `{ jobId }` and `data.csvUrl` only when `done`
- [x] All three endpoints require a valid access token
- [x] An unknown or expired job, or a job started by someone else (even in the same account), returns `404`
- [x] The worker scopes by the requester captured when the job started, not by a request context
- [x] Workers are a `ThreadPoolTaskExecutor` with 4 threads and a waiting queue of 100; jobs are not retried
- [x] Job state and file are in Redis and kept for 10 minutes after the job finishes
- [x] Services that do not opt in start without Redis, as before
- [x] The file has the spec's columns in order, **Checklist item** titles joined with `; `, rows by `updated_on` descending, and no soft-deleted or other-account **Task**s
- [x] The file is UTF-8, quotes commas, quotes and line breaks, prefixes cells starting with `=`, `+`, `-` or `@` with `'`, and has a header row when empty
- [x] The download is named `taskwell-tasks-<YYYYMMDD-HHMMSS>.csv`, and the gateway's CORS settings expose `Content-Disposition`
- [x] All three calls appear in the **Audit log**. The audit aspect currently covers only `task-service` packages, so an endpoint placed in `common` would not be logged without a change
- [x] Existing task endpoints, task events and the task cache are unchanged
- [x] HTTP tests start, poll and download with H2 and a Redis mock that remembers writes
