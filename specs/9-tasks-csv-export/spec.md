# Task CSV export

Replaces `specs/4-tasks-export-csv/spec.md`, which is outdated. Related issue: #13. Related decision: ADR 0016.

## Problem Statement

Users can create, view, update, delete and filter **Task**s, but cannot take their data out of the application. To back up **Task**s, analyse them in a spreadsheet or move them elsewhere, they have to copy rows by hand, which is impractical for a large list.

## Solution

An **Export** dropdown next to **Advanced filter** in the tasks table, offering **All data** and **Filtered data**. The **Export** runs as a background **Job**: the user keeps working, and the CSV file downloads by itself when it is ready, even if they have left the tasks page.

## User Stories

### Starting an export

1. As a user, I want an **Export** dropdown next to **Advanced filter**, so that I can start an export from the task list.
2. As a user, I want the dropdown to carry an export icon, so that I can recognise it at a glance.
3. As a user, I want to choose between **All data** and **Filtered data**, so that I control whether my current **Filter** applies.
4. As a user, I want **All data** to ignore my **Filter**, so that I get a complete copy.
5. As a user, I want **Filtered data** to apply the same name, status and created-on **Filter** as the task list, so that I get the slice I am looking at.
6. As a user, I want both choices to include every matching **Task**, so that I never receive only the current **Page**.
7. As a user, I want the export to start immediately without blocking the page, so that I can keep working.
8. As a user, I want a spinner on the Export control while an export runs, so that I know it is in progress.
9. As a user, I want the Export control disabled while an export runs, so that I do not start duplicates.

### Who gets what

10. As an **Account**, I want to export all of my account's **Task**s, so that I have the whole picture.
11. As an `ADMIN` **User**, I want to export all of my account's **Task**s, so that I can report on the team's work.
12. As a `USER` **User**, I want to export the **Task**s assigned to me, so that I have a copy of my own work.
13. As an **Account**, I want a `USER` to be unable to export **Task**s assigned to others, so that exports respect roles.
14. As a user, I want another account's **Task**s never to appear in my file, so that my data stays isolated.
15. As a user, I want only I to be able to see my export **Job** and file, even within my account, so that nobody else can fetch it.
16. As a user, I want deleted **Task**s left out, so that the file matches what exists.

### The file

17. As a user, I want one row per **Task** with the columns `id, status, name, description, checklistItems, account_id, assignee_id, inserted_on, updated_on`, so that the record is complete.
18. As a user, I want **Checklist item** titles joined with `; ` in one cell, so that the file stays one row per **Task**.
19. As a user, I want rows ordered by `updated_on`, newest first, so that recent changes are at the top.
20. As a user, I want `account_id` and `assignee_id` as plain ids, so that I can match them to my own records.
21. As a user, I want commas, quotes, line breaks and non-Latin text preserved, so that the file opens correctly.
22. As a user, I want cells that a spreadsheet could run as formulas neutralised, so that opening the file is safe.
23. As a user, I want a header row even when nothing matches, so that an empty export is clearly empty and not broken.
24. As a user, I want the file to show the data as it was when the export started running, so that edits made meanwhile cannot duplicate or drop rows.
25. As a user, I want the file named `taskwell-tasks-<YYYYMMDD-HHMMSS>.csv`, so that I can tell exports apart.

### Progress, completion and failure

26. As a user, I want the app to check the **Job** status for me, so that I do not have to refresh.
27. As a user, I want the file to download automatically when ready, so that I need no second click.
28. As a user, I want the export to continue when I move to another page of the app, so that I do not have to wait on the tasks table.
29. As a user, I want the Export control to still show the running export when I return to the tasks page, so that its state is accurate.
30. As a user, I want to see "Some error occurred, please try again later" when an export fails, so that I know to retry.
31. As a user, I want to dismiss that message, so that it does not stay in the way.
32. As a user, I want the app to give up after 10 minutes, so that I am never left with an endless spinner.
33. As a user, I want a clear failure when the system is too busy to accept an export, so that I can try again later.
34. As a user, I want the Export control usable again after success or failure, so that I can start another export.

### Operations and reuse

35. As an operator, I want a fixed number of exports to run at once with a bounded waiting queue, so that exports cannot exhaust the service.
36. As an operator, I want job status and files to expire by themselves, so that no cleanup is needed.
37. As an operator, I want export calls in the **Audit log** like other API calls, so that activity is traceable.
38. As a developer, I want the job mechanism shared between services, so that a future user export or task import works the same way through the same endpoints.

## Implementation Decisions

### Shared job mechanism (`common` module)

- `common` holds everything that is not specific to tasks: job state, queueing on a thread pool, status lookup, requester-only access, file storage and expiry. A service supplies, per job type, only how to produce its file.
- A service opts in explicitly, in the way services opt in to JWT security, so that services without Redis are unaffected.
- Workers come from Spring's `ThreadPoolTaskExecutor`: 4 threads and a waiting queue of 100. Nothing is built from scratch, and no message broker is used.
- A worker has no request context. The **Job** captures the requester's account id, subject id and role when it is started, and the worker applies scoping from those.
- Job states are `in_progress` (waiting or running), `done` and `failed`.
- Job state and the generated file live in the existing Redis. Both are kept for 10 minutes after the job finishes. An unfinished job's state is kept long enough that it cannot expire while it waits.
- Jobs are not retried automatically. Jobs waiting or running when the service restarts are lost.

### API contract (task-service)

| Endpoint | Purpose | Response |
|---|---|---|
| `POST /api/tasks/queue/export` | Start an export. Body: `mode` (`ALL` or `FILTERED`) and, for `FILTERED`, optional `name`, `status`, `insertedOn`. | `202` with `{ jobId }` |
| `GET /api/tasks/queue/{jobId}` | Status | `{ jobId, status, data, error }`; `data` is `{ csvUrl }` when `done`, otherwise `null` |
| `GET /api/tasks/queue/{jobId}/file` | The file | `text/csv`, UTF-8, `Content-Disposition: attachment` with the timestamped name |

- `jobId` is a UUID.
- All three require a valid access token.
- An unknown or expired job, or a job started by someone else, returns `404`.
- When the waiting queue is full, or job state cannot be written, the start request fails immediately with `503` and no job is left behind.
- The gateway's existing task route covers these paths. The gateway's CORS settings must expose `Content-Disposition` so the frontend can read the filename.

### CSV production (task-service)

- Scope: an **Account** and an `ADMIN` get all of the account's **Task**s; a `USER` gets the **Task**s whose assignee is that user. The task list itself is unchanged and still shows a `USER` the whole account, so a `USER` may receive fewer rows than the table shows.
- **Filtered data** uses the same filter rules as the task list. **All data** applies none. Soft-deleted **Task**s are always excluded.
- **Task**s are read 1,000 at a time. Each batch continues from the last row of the previous one (`updated_on` descending, then `id`), not by page number.
- One job is processed by one thread. All batches read from one consistent snapshot taken when the job starts running.
- **Checklist item**s are loaded per batch, not per **Task**, and finished batches are released from memory.
- Add a database index that supports reading an account's **Task**s in this order.
- Cells are quoted as usual for CSV. A cell starting with `=`, `+`, `-` or `@` is prefixed with `'`.
- Existing task endpoints, task events and the task cache are unchanged.

### Frontend

- A reusable `queue` module, not tied to tasks, holds the job API calls, a Redux Toolkit slice and a Redux-Saga flow: start, poll, download, fail. A caller supplies the resource and job type.
- The saga lives with the app-wide sagas, so it keeps running when the user leaves the tasks page. A full page reload abandons the export.
- Polling is every 2 seconds. After 3 consecutive failed polls the interval backs off (2s, 4s, 8s). The flow gives up 10 minutes after the start.
- The file is fetched with the API client, which sends the access token, and then saved by the browser. `csvUrl` cannot be used as a plain link.
- The tasks table gets the **Export** dropdown, built from the design system's dropdown, and a dismissible error banner. **Filtered data** sends the current filter values.
- The design system gets a `Spinner` component with an optional `small` property; the export uses the small one.

## Testing Decisions

A good test asserts what a caller or user can observe: responses, file contents and what is on screen. It does not depend on private helpers, thread pool internals or the shape of stored state.

There is one test point on each side.

**task-service HTTP endpoints.** Each test starts a job, polls until it finishes and downloads the file, using the real service and the H2 test database, with Redis mocked as the existing tests do (the mock has to remember what is written). Cover:

- scope for an **Account**, an `ADMIN` and a `USER`, and isolation between accounts
- **All data** and **Filtered data**, and exclusion of deleted **Task**s
- columns, ordering, **Checklist item** joining, quoting, formula neutralising and the empty result
- more than 1,000 **Task**s, so that batch boundaries are exercised, including equal `updated_on` values
- job states, including a failing job
- `404` for unknown jobs and other people's jobs, and `503` when the queue is full

Prior art: the existing task controller and task security controller tests.

**Tasks table with the real store and saga**, with only the API client mocked. Cover the dropdown, the payload for each mode, the disabled state with spinner, polling and backoff, the 10-minute give-up, the error banner and dismissal, the download, and an export that finishes after the table is unmounted. Prior art: the existing tasks table test and saga tests.

The shared job code and the `Spinner` are tested through these two points. Reuse of the shared code is not proven until a second job type uses it.

The snapshot guarantee depends on database isolation behaviour, so check it by hand against PostgreSQL, along with the time to export 100,000 **Task**s.

## Out of Scope

- CSV import, user exports and any other job type
- A message broker or a separate job service
- Progress percentages, WebSocket push of progress, and cancelling a job
- Surviving a service restart or a page reload
- Running several task-service instances as a tested setup
- Object storage or disk storage for files
- User names or other user details in the file
- Changing which **Task**s the task list shows to a `USER`
- Localised headers or messages
- Fixing the assignee validation bug (#23)

## Further Notes

- The design and test size is a `tasks` table of up to 100,000 rows, about a 50 MB file. This is not a limit the application enforces. Long descriptions and many **Checklist item**s make the file larger, and much larger exports would need storage other than Redis.
- The file shares Redis with the task cache. Check that the current Redis command timeout is enough to write a file of this size.
- The status codes (`202`, `404`, `503`) and the retention of unfinished job state were chosen while writing this spec and were not discussed beforehand.
- Implementation status: COMPLETE — all 4 backend and 2 frontend tickets implemented and committed (see issues/INDEX.md), plus a fix so that logout stops a running export. The real frontend was run in headless Chrome against the real gateway, auth, user and task services with PostgreSQL and Redis; no contract mismatch was found. Kafka was not running, and other browsers were not tried.
- Known limitations at implementation time:
  - A `404` while polling is retried like any failed poll, so an unknown or expired job shows the error only after 10 minutes.
  - The file is held in memory as one string. With a 768 MB heap, one of four concurrent 47 MB exports failed with `OutOfMemoryError`.
  - State of an unfinished job lasts 24 hours. If Redis fails mid-job, the job can show `in_progress` until then.
  - After logout, a token refresh slower than 5 s can leave a live refresh cookie, reloading during that wait means logout is never sent, and a new request from an unrelated flow can still try a refresh.
  - The CSV has no byte order mark, so Excel may garble non-Latin text.
