# 02: Export failure handling

**What to build:** A user whose **Export** fails sees a clear message they can dismiss, can try again, and is never left with an endless spinner.

**Blocked by:** 01

**Status:** Implemented

- [x] A `failed` job, a rejected start (including `503`) or a failed download shows "Some error occurred, please try again later"
- [x] The message can be dismissed
- [x] After 3 consecutive failed polls the interval backs off (2s, 4s, 8s)
- [x] The flow gives up 10 minutes after the start and shows the same message
- [x] The control is usable again after any failure
- [x] Tests cover backoff, the 10-minute give-up, the banner and its dismissal
