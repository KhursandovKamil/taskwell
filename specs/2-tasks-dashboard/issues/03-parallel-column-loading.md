# 03: Parallel column loading on mount

**What to build:** On dashboard mount, fetch tasks for all three columns in parallel — one request per status (TODO, IN PROGRESS, DONE), each requesting page 1 with size 20. Reuse the existing `GET /api/tasks?status=&page=&size=` endpoint.

**Blocked by:** 02 (Dashboard board)

**Status:** Implemented

- [x] three parallel API requests on mount, one per column status
- [x] each request fetches page 1, size 20
- [x] tasks for each column stored and displayed in that column only
