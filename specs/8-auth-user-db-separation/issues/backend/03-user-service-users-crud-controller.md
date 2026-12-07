# 03: `user-service` CRUD controller for `users_db.users` with soft-delete filtering

**What to build:** `user-service` exposes `POST /users` (create a `users_db.users` row with a caller-supplied id), `GET /users` (list, excluding soft-deleted rows), `GET /users/{id}` (fetch one), `PUT /users/{id}` (update names, username, email, hidden/deleted flags), and `DELETE /users/{id}` (mark `is_deleted`). The `users` entity uses `@WhereNotDeleted` so all queries exclude soft-deleted users automatically. Email and username are unique within `users_db`. Roles live in `auth_db` only, not `users_db`.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] `POST /users` creates a row with the caller-supplied id; rejects duplicate email/username
- [ ] `GET /users` lists non-deleted users; soft-deleted users never appear
- [ ] `GET /users/{id}` returns a single user by id
- [ ] `PUT /users/{id}` updates first name, last name, surname, username, email, hidden flag
- [ ] `DELETE /users/{id}` marks `is_deleted` without removing the row
- [ ] Controller-layer tests against an embedded database verify all of the above
