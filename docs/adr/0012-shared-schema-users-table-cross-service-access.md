# Shared schema for cross-service users table access

`user-service` reads and writes the same `users` table that `auth-service` owns, in the `auth_db` database. `auth-service` retains schema ownership (`spring.jpa.hibernate.ddl-auto=update`); `user-service` uses `spring.jpa.hibernate.ddl-auto=validate` so it never mutates the shared `users` or `refresh_tokens` tables. Both services connect to `jdbc:postgresql://localhost:5432/auth_db` locally and to the `auth_db` database on the shared Postgres container in Docker.

## Considered options

- **Shared schema (chosen)**: both services query the same `users` table directly. Simplest cross-service queries and enforcement; no replication lag, no extra infrastructure. `user-service` is read-only with respect to schema evolution (validate mode) while `auth-service` owns migrations.
- **Separate databases**: each service owns its own `users` copy. Requires replication or a sync mechanism between `auth-service` and `user-service`, introducing eventual consistency and operational complexity. Rejected.
- **Foreign-data wrapper (FDW)**: `user-service` reads `auth-service`'s `users` table via Postgres FDW. Adds configuration and operational burden for a read pattern that is already local within the same cluster. Rejected.

## Consequences

- `user-service` datasource URL is `jdbc:postgresql://localhost:5432/auth_db` (local) and `jdbc:postgresql://postgres-taskwell-service:5432/auth_db` (Docker).
- `user-service` repository queries append `is_deleted = FALSE` and `is_hidden = FALSE` filters, including `findByEmailAndIsDeletedFalseAndIsHiddenFalse` used for registration duplicate checks.
- Schema changes to `users` are made in `auth-service`; `user-service` validates against the existing schema at startup.
