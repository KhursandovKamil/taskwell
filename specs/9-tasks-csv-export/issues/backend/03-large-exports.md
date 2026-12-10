# 03: Large exports

**What to build:** An **Export** of up to 100,000 **Task**s completes with a file that has no duplicated or missing rows, even while **Task**s are being edited.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] **Task**s are read 1,000 at a time, each batch continuing from the last row of the previous one (`updated_on` descending, then `id`), not by page number
- [ ] One thread processes a job, and all batches read from one snapshot taken when the job starts running
- [ ] **Checklist item**s are loaded per batch, and finished batches are released from memory
- [ ] A database index supports reading an account's **Task**s in export order
- [ ] A test exports more than 1,000 **Task**s, including equal `updated_on` values across a batch boundary
- [ ] Checked by hand against PostgreSQL: the snapshot holds during concurrent edits, and the time to export 100,000 **Task**s is recorded
- [ ] Checked that the Redis command timeout is enough to write a file of about 50 MB
