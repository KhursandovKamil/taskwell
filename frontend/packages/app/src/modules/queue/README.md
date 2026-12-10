# Queue Module

Runs a background job on a backend service and downloads the file it produces. Not tied to any domain: the caller supplies the resource and job type.

## Usage

```ts
dispatch(
  queueSlice.actions.request({ resource: 'tasks', jobType: 'export', body }),
);
```

Whether that job is running is read from `queueSlice.selectors.running`, and whether it has failed from `queueSlice.selectors.failed`, both keyed by `getJobKey({ resource, jobType })`. `queueSlice.actions.dismiss({ resource, jobType })` clears the failure, as does the next `request`.

## Flow

1. `POST /api/{resource}/queue/{jobType}` with `body`, which returns `jobId`.
2. `GET /api/{resource}/queue/{jobId}` every `POLL_INTERVAL_MS` while the status is `in_progress`.
3. On `done`, `GET /api/{resource}/queue/{jobId}/file` with the API client, then save it under the name from `Content-Disposition`.

A `failed` job, a failed start or a failed download ends the flow with `failure`.

A failed poll is retried. From the third consecutive failed poll the interval doubles each time (4s, then 8s at most), and a successful poll restores `POLL_INTERVAL_MS`.

A flow still unfinished `JOB_TIMEOUT_MS` (10 minutes) after `request` ends with `failure`.

`authSlice.actions.logout` cancels every running flow, aborts its request in flight and clears `running` and `failed`.

`queueSaga` is started by the root saga, so a job keeps running when the page that started it is left. A full page reload abandons it.
