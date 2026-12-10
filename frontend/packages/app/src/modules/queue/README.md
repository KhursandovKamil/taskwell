# Queue Module

Runs a background job on a backend service and downloads the file it produces. Not tied to any domain: the caller supplies the resource and job type.

## Usage

```ts
dispatch(
  queueSlice.actions.request({ resource: 'tasks', jobType: 'export', body }),
);
```

Whether that job is running is read from `queueSlice.selectors.running`, keyed by `getJobKey({ resource, jobType })`.

## Flow

1. `POST /api/{resource}/queue/{jobType}` with `body`, which returns `jobId`.
2. `GET /api/{resource}/queue/{jobId}` every `POLL_INTERVAL_MS` while the status is `in_progress`.
3. On `done`, `GET /api/{resource}/queue/{jobId}/file` with the API client, then save it under the name from `Content-Disposition`.

A `failed` job or a failed request ends the flow with `failure`.

`queueSaga` is started by the root saga, so a job keeps running when the page that started it is left. A full page reload abandons it.
