# 06: Tasks table

**What to build:** The root-route tasks table with Redux slice/saga + axios wiring to the task-service via the gateway. Columns: name, created on, updated on, status. Pagination default 20 with a 10/20/50/100 selector. Sorting with default = uncompleted first, then by name. A filter modal (name, created date, status) persisted to `localStorage`. Pagination and sorting available as optional URL query params (`?page=`, `?size=`, `?sort=`), falling back to page 1 / size 20 when absent. All code lives in `frontend/packages/app/src/`.

**Blocked by:** 04 (Tasks CRUD API)

**Status:** Implemented

- [x] table at root route shows columns: name, created on, updated on, status (`frontend/packages/app/src/`)
- [x] data fetched via Redux Saga + axios through the gateway (task-service)
- [x] page-size selector 10/20/50/100; default 20
- [x] sorting by name, created date, updated date, status
- [x] default sort: uncompleted tasks first, then by name
- [x] filter modal (name, created date, status); chosen filters persisted to `localStorage`
- [x] `?page=`, `?size=`, `?sort=` URL query params drive table state; absent params → page 1, size 20
