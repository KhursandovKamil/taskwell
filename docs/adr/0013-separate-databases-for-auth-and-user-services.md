# Separate databases for auth and user services

auth-service and user-service previously shared `auth_db` (ADR 0012). The domain model now splits authentication concerns from user/account concerns: `auth_db` holds authentication-only columns, while `users_db` holds user/account columns and optional profiles. Services communicate via synchronous REST client only.

Considered Options:

- **Shared schema (ADR 0012)**: both services query the same `users` table in `auth_db`. Dropped because it mixes authentication columns with user/account columns and prevents independent ownership.
- **Separate databases with Kafka sync**: `auth-service` publishes user-created events to Kafka; `user-service` consumes them to mirror rows. Dropped because it adds eventual consistency and violates the REST-only communication rule.
- **Separate databases with synchronous REST (chosen)**: `auth-service` owns `auth_db` (`users`, `refresh_tokens`); `user-service` owns `users_db` (`users`, `profiles`). `auth-service` generates ids and calls `user-service` via REST during signup to create the matching `users_db.users` row. `users_db.profiles` is optional, 1:1 with `users_db.users`, inserted lazily on first profile save.

Consequences:

- Two databases to provision and back up instead of one.
- `email` and `username` are duplicated across `auth_db.users` and `users_db.users`; changes propagate via REST.
- `is_deleted` on `auth_db.users` is the soft-delete source of truth, mirrored in `users_db.users` for local filtering.
- Cross-service user reads require REST calls instead of direct SQL joins.
