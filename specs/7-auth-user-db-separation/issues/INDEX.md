# Auth & User Database Separation — Issues

## Backend

| # | File | Status |
|---|------|--------|
| 1 | `backend/01-shared-where-not-deleted-annotation.md` | Implemented |
| 2 | `backend/02-provision-users-db.md` | Implemented |
| 3 | `backend/03-user-service-users-crud-controller.md` | Implemented |
| 4 | `backend/04-auth-service-auth-only-signup-propagation.md` | Implemented |
| 5 | `backend/05-user-service-optional-profile.md` | Implemented |
| 6 | `backend/06-task-service-soft-delete-assignment.md` | Implemented |
| 7 | `backend/07-commit-adr-0013-glossary.md` | Implemented |

## Frontend

None — frontend UI changes are out of scope for this spec.

## Dependency order / frontier

- Ready now (no blockers): 01, 02, 07
- After 02: 03, 05
- After 03: 04
- After 01 + 03: 06
