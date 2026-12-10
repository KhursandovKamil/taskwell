# 02: Export failure handling

**What to build:** A user whose **Export** fails sees a clear message they can dismiss, can try again, and is never left with an endless spinner.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] A `failed` job, a rejected start (including `503`) or a failed download shows "Some error occurred, please try again later"
- [ ] The message can be dismissed
- [ ] After 3 consecutive failed polls the interval backs off (2s, 4s, 8s)
- [ ] The flow gives up 10 minutes after the start and shows the same message
- [ ] The control is usable again after any failure
- [ ] Tests cover backoff, the 10-minute give-up, the banner and its dismissal
