# 04: Job failure paths

**What to build:** A caller always learns what happened to an **Export**: a job that breaks reports `failed`, and a job that cannot be accepted is refused immediately.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] A job whose file cannot be produced or stored reports `failed`, with `data` set to `null`
- [ ] When the waiting queue is full, the start request returns `503` and leaves no job behind
- [ ] When job state cannot be written, the start request returns `503` and leaves no job behind
- [ ] An unfinished job's state cannot expire while it waits or runs
- [ ] A `failed` job is kept for 10 minutes, then returns `404`
- [ ] HTTP tests cover a failing job and the full queue
