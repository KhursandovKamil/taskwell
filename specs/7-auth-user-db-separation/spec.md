# Auth & User Database Separation

## Problem Statement

`auth-service` and `user-service` currently share a single `auth_db` database with one shared `users` table (ADR 0012). This mixes authentication-only columns with user/account columns, so neither service fully owns its domain data. `auth-service` needs to own only authentication state (email, password hash, role, verification, soft delete), while `user-service` needs to own user/account data (names, parent account, username, email duplication) and optional **User profile** details (address, city, social links, bio, phone). The two services must connect to each other only through a synchronous REST client, and there must be no cross-database foreign keys. Soft-deleted **Auth user** rows must be excluded from all **User** queries automatically.

## Solution

Split authentication from user/account data into two databases: `auth-service` connects to `auth_db` (`users`, `refresh_tokens`) and `user-service` connects to `users_db` (`users`, `profiles`). `auth-service` generates ids, writes `auth_db.users`, then synchronously calls `user-service` via REST client to create the matching `users_db.users` row with the same id. `users_db.profiles` is optional and 1:1 with `users_db.users`; the row is inserted lazily only when the user first saves their profile. A shared `@WhereNotDeleted` pattern auto-appends `is_deleted = false` to every query on soft-deletable entities in both `user-service` and `task-service`. `is_deleted` on `auth_db.users` is the soft-delete source of truth and is mirrored in `users_db.users`.

## User Stories

1. As a new user, I want to sign up with email, password, first name, last name, and a mandatory username, so that I can create an account and obtain an **Auth user** record.
2. As a new user, I want my signup to create a matching **User** row in `users_db` automatically, so that my account and profile data exist without me calling a second endpoint.
3. As a new user, I want no **User profile** row to exist until I first save my profile, so that profiles remain optional.
4. As a registered user, I want to log in with email and password, so that I receive an access token and refresh token.
5. As a logged-in user, I want my **Username** to be unique across both databases, so that I can be consistently identified across services.
6. As an account owner, I want to create additional **Users** under my account, so that teammates can join the same account.
7. As an account owner, I want to set a parent account (or none) when creating a **User**, so that I can distinguish accounts from users.
8. As a user, I want to view my own profile, so that I can see my saved optional details.
9. As a user, I want to save my profile with address, country code, city, LinkedIn URL, Facebook URL, website, bio, and mandatory phone, so that my extended details are stored.
10. As a user, I want my profile row to be created on first save only, so that updating an existing profile does not duplicate rows.
11. As a user, I want optional profile fields (address, country code, city, LinkedIn URL, Facebook URL, website, bio) to be leaveable blank, so that I only share what I want.
12. As a user, I want phone to be mandatory when saving a profile, so that a contact number is always captured.
13. As an account owner or admin, I want to update a **User**'s first name, last name, surname, and username, so that account details stay current.
14. As an account owner or admin, I want changes to email or username in `auth_db` to propagate to the duplicated columns in `users_db`, so that both databases stay consistent.
15. As an account owner or admin, I want to hide or unhide a **User**, so that I can remove a user from listings without deleting them.
16. As an account owner, I want to soft-delete a **User**, so that the user can no longer sign in or be fetched.
17. As an account owner, I want soft-deleted **Users** to be excluded from all user listings and task assignment lookups automatically, so that deleted users do not surface in the UI.
18. As a task assignee, I want to be assigned to tasks only if I am a non-deleted **User** in the same account, so that deleted users cannot receive tasks.
19. As a developer, I want `is_deleted` on `auth_db.users` to be the source of truth for soft delete, so that there is a single authoritative deletion signal.
20. As a developer, I want `is_deleted` mirrored in `users_db.users` and filtered by `@WhereNotDeleted`, so that `user-service` and `task-service` can enforce soft delete locally without cross-service calls.
21. As a developer, I want `auth-service` and `user-service` to communicate only via synchronous REST client, so that there is no eventing infrastructure or eventual consistency between them.
22. As an operator, I want `users_db` provisioned on the shared Postgres container alongside `auth_db`, so that both services have their own databases in local dev and Docker.
23. As an operator, I want `user-service` to own migrations for `users_db` (`users`, `profiles`), so that schema evolution is independent from `auth-service`.
24. As a developer, I want `user-service` to validate user existence and soft-delete status locally when assigning tasks, so that task assignment does not require a REST call to `auth-service`.

## Implementation Decisions

- **Databases**: `auth-service` connects to `auth_db`; `user-service` connects to `users_db`. Both on the shared Postgres container.
- **`auth_db.users` columns** (auth source of truth): `id, email, password_hash, role, username (mandatory), is_verified, email_verification_token, email_verification_expires_at, is_hidden, is_deleted`. This supersedes the wider column set in ADR 0012.
- **`users_db.users` columns**: `id (= auth_db.users.id), parent_id (optional; NULL = account), first_name, last_name, surname (optional), email (duplicated), username (duplicated)`. `is_deleted` mirrored from `auth_db.users`.
- **`users_db.profiles` columns**: `id (= users_db.users.id; PK + FK + unique = 1:1), address, country_code, city, linkedin_url, facebook_url, website, bio (all optional), phone (mandatory)`. Row inserted lazily on first profile save only.
- **Id generation**: `auth-service` generates the id and sends it to `user-service` via REST during signup; `user-service` inserts `users_db.users` with that exact id (no auto-generation).
- **Provisioning**: `auth-service` calls `user-service` via synchronous REST client during signup to create `users_db.users`. No Kafka or eventing.
- **Update propagation**: Changes to `email`/`username`/`role` in `auth_db.users` propagate to `users_db.users` via the same REST channel; each service is source of truth for its own columns and never mutates the other's table directly.
- **Soft delete**: A shared `@WhereNotDeleted` annotation (under `common`) auto-appends `is_deleted = false` to all queries on soft-deletable entities. Applies to `users_db.users` in `user-service` and `tasks` in `task-service`. `is_deleted` on `auth_db.users` is the source of truth; mirrored in `users_db.users`.
- **Task assignment validation**: `user-service` validates target user existence and `is_deleted = false` locally against `users_db.users`; no REST call to `auth-service`.
- **Superseded ADR**: ADR 0012 (shared schema) is superseded by the new separate-databases decision recorded in ADR 0013.
- **No file paths or code snippets** included, per spec conventions.

## Testing Decisions

- A good test verifies external behavior through the highest available seam only: HTTP requests and responses, status codes, and response bodies. Tests do not assert on repository implementations, SQL, or entity field states directly.
- **Seam 1 (primary)**: HTTP controller layer tested end-to-end (MockMvc/TestRestTemplate against an embedded database). Covers signup → inter-service REST call → `users_db.users` creation, login, user CRUD, profile CRUD, soft-delete filtering, and task assignment validation. Matches the existing test pattern used by task-service and notification-service.
- **Seam 2 (new)**: Inter-service REST client tested by mocking the REST client (WireMock / MockRestServiceServer). Verifies the correct payload is sent to `user-service` during signup, success is handled, and user-service unavailability causes signup to fail appropriately.
- Prior art: existing controller tests in task-service and notification-service using MockMvc against embedded databases.

## Out of Scope

- Frontend UI changes for signup, profile, or user management pages.
- Email verification, password reset, and forgot-password flows (covered by the existing auth-service spec).
- Refresh token rotation and logout (covered by the existing auth-service spec).
- Task CRUD beyond assignment validation (task-service owns task CRUD).
- Cross-service reads that require joining `auth_db.users` and `users_db.users` via SQL (not possible across databases; use REST instead).
- Kafka or any asynchronous eventing between services.
- Profile deletion cleanup when a user is deleted (profiles are optional; no cleanup required per decision).

## Further Notes

- ADR 0013 records the separate-databases decision and supersedes ADR 0012.
- Glossary terms added: Auth user, User profile, Username.
- `users_db` must be created on the Postgres container (init script or docker-compose) before `user-service` starts.
- `user-service` uses `ddl-auto=update` for `users_db` schema ownership; `auth-service` keeps `ddl-auto=update` for `auth_db`.
