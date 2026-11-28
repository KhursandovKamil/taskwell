# 06: Tasks table

**What to build:** The root-route tasks table with Redux slice/saga + axios wiring to the task-service via the gateway. Columns: name, created on, updated on, status. Pagination default 20 with a 10/20/50/100 selector. Sorting with default = uncompleted first, then by name. A filter modal (name, created date, status) persisted to `localStorage`. Pagination and sorting available as optional URL query params (`?page=`, `?size=`, `?sort=`), falling back to page 1 / size 20 when absent. All code lives in `frontend/packages/app/src/`.

**Blocked by:** 04 (Tasks CRUD API)

**Status:** ready-for-agent

- [ ] table at root route shows columns: name, created on, updated on, status (`frontend/packages/app/src/`)
- [ ] data fetched via Redux Saga + axios through the gateway (task-service)
- [ ] page-size selector 10/20/50/100; default 20
- [ ] sorting by name, created date, updated date, status
- [ ] default sort: uncompleted tasks first, then by name
- [ ] filter modal (name, created date, status); chosen filters persisted to `localStorage`
- [ ] `?page=`, `?size=`, `?sort=` URL query params drive table state; absent params → page 1, size 20
