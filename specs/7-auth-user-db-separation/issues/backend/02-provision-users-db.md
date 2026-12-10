# 02: Provision `users_db`; `user-service` owns `users` and `profiles` migrations

**What to build:** `users_db` is provisioned on the shared Postgres container alongside `auth_db` (locally and in Docker Compose). `user-service` connects to `users_db` and owns schema evolution for `users` (`id, parent_id, first_name, last_name, surname, email, username, is_deleted`) and `profiles` (1:1 with `users`, optional address/country_code/city/linkedin_url/facebook_url/website/bio, mandatory phone) via versioned migrations, switching to `ddl-auto=update` for `users_db`. `auth-service` keeps `auth_db` unchanged.

**Blocked by:** None (can start immediately)

**Status:** Implemented

- [x] `users_db` created locally and on the shared Postgres container in Docker Compose
- [x] `user-service` datasource points to `users_db`; `auth-service` stays on `auth_db`
- [x] `user-service` owns migrations for `users` and `profiles`; migrations apply cleanly against local PostgreSQL
- [x] `user-service` boots against `users_db` with `ddl-auto=update`
