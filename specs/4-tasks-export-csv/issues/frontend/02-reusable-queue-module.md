# 02: Reusable queue module

**What to build:** A new top-level `modules/queue/` package decoupled from tasks so future exports (users) and CSV upload can reuse the same polling and download logic. It provides types, API functions, and a `useExportTasks` hook that starts a job, polls its status every ~2 seconds with exponential backoff after repeated failures, triggers a browser download on success, and surfaces errors on failure.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `modules/queue/_types/export.ts` with `ExportJobResult`, `ExportJobRequest`, `UseExportTasksReturn`
- [ ] `modules/queue/_api/export.ts` with `startExport(request) → jobId`, `getExportStatus(jobId) → ExportJobResult`, `downloadExportCsv(jobId) → Blob`
- [ ] `modules/queue/_hooks/useExportTasks.ts` returning `{ isLoading, error, data, startExport, reset }`, polls ~2s, exponential backoff after 3 consecutive failures (2s → 4s → 8s), triggers download via `csvUrl` on `done`, error on `failed`
- [ ] `modules/queue/index.ts` barrel re-exporting hook and types
- [ ] Network-mocked tests covering start, poll until done/failed, backoff, download trigger, error exposure
