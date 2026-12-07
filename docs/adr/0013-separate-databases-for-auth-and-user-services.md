# Separate databases for auth and user services

ADR 0013 supersedes ADR 0012 (shared schema). `auth-service` owns `auth_db` and `user-service` owns `users_db`; the services communicate only via a synchronous REST client, and there are no cross-database foreign keys. `auth_db` holds authentication-only columns, while `users_db` holds user/account columns and optional profiles.

Considered Options:

- **Shared schema (ADR 0012)**: both services query the same `users` table in `auth_db`. Dropped because it mixes authentication columns with user/account columns and prevents independent ownership.
- **Separate databases with Kafka sync**: `auth-service` publishes user-created events to Kafka; `user-service` consumes them to mirror rows. Dropped because it adds eventual consistency and violates the REST-only communication rule.
- **Separate databases with synchronous REST (chosen)**: `auth-service` owns `auth_db` (`users`, `refresh_tokens`); `user-service` owns `users_db` (`users`, `profiles`). `auth-service` generates ids and calls `user-service` via REST during signup to create the matching `users_db.users` row. `users_db.profiles` is optional, 1:1 with `users_db.users`, inserted lazily on first profile save.

Consequences:

- `auth-service` owns the auth-only columns on `auth_db.users`: `id`, `email`, `password_hash`, `role`, `username` (mandatory), `is_verified`, `email_verification_token`, `email_verification_expires_at`, `is_hidden`, `is_deleted`.
- `user-service` owns the user/account columns on `users_db.users`: `id` (same value as `auth_db.users.id`), `parent_id` (optional; NULL means the row is an account), `first_name`, `last_name`, `surname` (optional), `email` (duplicated), `username` (duplicated), plus mirrored `is_deleted`. `user-service` also owns the optional `users_db.profiles` table, 1:1 with `users_db.users`.
- No cross-database foreign keys: `users_db.users` references no table in `auth_db`, and `auth_db` references no table in `users_db`. The shared `id` is a logical link only.
- `is_deleted` on `auth_db.users` is the soft-delete source of truth; it is mirrored in `users_db.users` for local filtering.
- The shared `@WhereNotDeleted` pattern (in `common`) auto-appends `is_deleted = false` to every query on soft-deletable entities in both `user-service` and `task-service`.
- Two databases to provision and back up instead of one.
- `email` and `username` are duplicated across `auth_db.users` and `users_db.users`; changes propagate via REST.
- Cross-service user reads require REST calls instead of direct SQL joins.
