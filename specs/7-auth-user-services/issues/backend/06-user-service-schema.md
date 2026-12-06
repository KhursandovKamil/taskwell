# 06: User-service database schema

**What to build:** JPA entities and repositories for tasks (updated with account_id and assignee_id) and user management. Reuses the `users` table from auth-service (shared schema or foreign-data wrapper).

**Blocked by:** 05-user-service-scaffold, 02-auth-service-schema

**Status:** ready-for-agent

- [ ] `Task` entity updated: add `accountId` (not null), `assigneeId` (nullable FK to users)
- [ ] `TaskRepository` with `findByAccountId`, `findByIdAndAccountId`
- [ ] Migration: `ALTER TABLE tasks ADD COLUMN account_id BIGINT NOT NULL`, `ADD COLUMN assignee_id BIGINT REFERENCES users(id)`, indexes
- [ ] Tasks queries always filtered by account_id from security context
