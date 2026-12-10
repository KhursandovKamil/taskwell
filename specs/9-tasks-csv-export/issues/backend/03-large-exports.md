# 03: Large exports

**What to build:** An **Export** of up to 100,000 **Task**s completes with a file that has no duplicated or missing rows, even while **Task**s are being edited.

**Blocked by:** 01

**Status:** Implemented

- [x] **Task**s are read 1,000 at a time, each batch continuing from the last row of the previous one (`updated_on` descending, then `id`), not by page number
- [x] One thread processes a job, and all batches read from one snapshot taken when the job starts running
- [x] **Checklist item**s are loaded per batch, and finished batches are released from memory
- [x] A database index supports reading an account's **Task**s in export order
- [x] A test exports more than 1,000 **Task**s, including equal `updated_on` values across a batch boundary
- [x] Checked by hand against PostgreSQL: the snapshot holds during concurrent edits, and the time to export 100,000 **Task**s is recorded
- [x] Checked that the Redis command timeout is enough to write a file of about 50 MB

## Measured

100,000 **Task**s with 300,000 **Checklist item**s, PostgreSQL 16 and Redis 8 in throwaway containers, task-service on the host (JDK 27, Apple Silicon).

| Check | Result |
|---|---|
| Export of 47 MB, start to `done` | 1.4 to 2.0 s |
| Export of 120 MB, start to `done` | 2.0 to 2.6 s |
| Edits committed while the export ran | 100,000 rows, none duplicated, missing or edited. Without `REPEATABLE_READ`: 1,000 duplicated, 1,500 missing |
| Redis timeout of 1 s, four exports of 47 MB at once, 5 rounds | No timeouts |
| Redis timeout of 200 ms, same load | Timeouts, jobs `failed` |
| Heap of 768 MB, four exports of 47 MB at once | One of four fails with `OutOfMemoryError` |
| Heap of 1984 MB, four exports of 47 MB at once | All succeed |
| Heap of 1984 MB, four exports of 120 MB at once | One of four fails with `OutOfMemoryError` |
