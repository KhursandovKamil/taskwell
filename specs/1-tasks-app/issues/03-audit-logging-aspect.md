# 03: Audit logging aspect

**What to build:** Automatic, controller-unaware audit logging of every API call. An `audit_log` table (id PK, method, request_url, request_payload, status, inserted_on; no response body) plus a global Spring AOP `@Around` aspect intercepting all controller methods and writing one row per call. A smoke controller endpoint proves end-to-end logging; no controller contains logging code. All code lives under `backend/task-service/`.

**Blocked by:** 01 (backend scaffold)

**Status:** Implemented

- [x] `audit_log` Flyway migration under `backend/task-service/src/main/resources/db/migration/`: id PK, method, request_url, request_payload, status, inserted_on; no response body column
- [x] global Spring AOP `@Around` aspect (in `backend/task-service/`) intercepts all controller methods automatically
- [x] aspect logs method, request URL, request payload, status, inserted_on; does not log response body
- [x] smoke controller endpoint exists (in `backend/task-service/`); calling it inserts an audit row automatically with zero logging code in the controller
- [x] aspect applies to all task-service controllers without per-endpoint code
