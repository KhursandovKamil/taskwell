# 04: Job failure paths

**What to build:** A caller always learns what happened to an **Export**: a job that breaks reports `failed`, and a job that cannot be accepted is refused immediately.

**Blocked by:** 01

**Status:** Implemented

- [x] A job whose file cannot be produced or stored reports `failed`, with `data` set to `null`
- [x] When the waiting queue is full, the start request returns `503` and leaves no job behind
- [x] When job state cannot be written, the start request returns `503` and leaves no job behind
- [x] An unfinished job's state cannot expire while it waits or runs
- [x] A `failed` job is kept for 10 minutes, then returns `404`
- [x] HTTP tests cover a failing job and the full queue
