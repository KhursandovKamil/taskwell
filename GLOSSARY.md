# Task Management

Users create, view, update, and delete tasks through a web interface. Each task can hold checklist items but no attachments. Authentication is in-house; access is scoped by account.

## Language

**Account**:
A billing and isolation boundary. An account can log in with email and password. An account owns one or more **Users** and one or more **Tasks**. Stored in the `users` table with `parent_id = NULL`.
_Avoid_: workspace, organization, tenant, customer

**User**:
A person who belongs to exactly one **Account**. A user can log in with email and password. A user has a **Role** of `ADMIN` or `USER`. Stored in the `users` table with `parent_id` pointing to its account.
_Avoid_: member, employee, collaborator

**Role**:
An authorization level. `OWNER` is assigned only to an **Account**. `ADMIN` and `USER` are assigned only to a **User**. `OWNER` can deactivate an account; `ADMIN` cannot. `USER` cannot manage other users.
_Avoid_: permission, privilege, authority

**Task**:
A unit of work a user creates, tracks, and completes. A task belongs to exactly one **Account** (`account_id`) and is always assigned to either a **User** or the **Account** itself. Unless another assignee is chosen, it is assigned to whoever created it. A task has a name, an optional description, a status, creation and update timestamps, and owns zero or more **Checklist item**s.
_Avoid_: to-do, item, ticket

**Checklist item**:
A single step that belongs to a **Task**, with a title and a completed/not-completed flag. Checklist items are deleted when their **Task** is deleted; a task never outlives its items and items never exist without a task.
_Avoid_: subtask, step

**Status**:
A free-form text label on a **Task** that expresses where it is in its lifecycle. The only canonical values are `TODO`, `IN PROGRESS`, and `DONE`; no other status is valid. A task is "completed" when its status is `DONE`; there is no separate completed flag on a task. Tasks are removed by soft delete, not by changing status.
_Avoid_: state, condition

**Completed task**:
A **Task** whose status denotes completion (conventionally DONE). Contrast with a **Checklist item**, which carries its own completed flag; completing every item does not by itself complete the **Task**.
_Avoid_: done task, finished task

**Uncompleted task**:
A **Task** that is not a **Completed task**. The default sort of the task list surfaces uncompleted tasks first.
_Avoid_: open task, pending task

**Filter**:
A saved set of criteria used to narrow the task list: a task name substring, a status, and/or a created-on date. Chosen filters persist in the browser and survive a reload; pagination and sorting live in the URL instead.
_Avoid_: search, query

**Notification**:
A record of a task event (created, updated, or deleted) that a user can review. A notification has a title, an optional message, a read/unread flag, and an insertion timestamp. Notifications are currently global (not scoped to any account or user); when accounts and users are introduced, notifications become scoped so that an account sees notifications for tasks created or updated by itself or its users, an admin user sees the same, and a user with the `USER` role sees only notifications for tasks they created or that are assigned to them.
_Avoid_: alert, message, event log

**Page**:
A slice of a list defined by a page number and a page size (10, 20, 50, 100, or 200). The list is paginated, sortable, and filterable at the same time; default page size is 20.
_Avoid_: chunk, batch

**Theme**:
A named visual style applied to the application — one of several built-in light or dark themes — chosen by the user, persisted in the browser, and extensible through a theme registry without touching application code.
_Avoid_: skin, look, color scheme

**Audit log**:
A record of one API call: HTTP method, request URL, request payload, response status, and insertion timestamp. Every controller call is logged automatically by a cross-cutting aspect; controllers contain no logging code, and response bodies are never recorded.
_Avoid_: access log, request log, trail

**Authentication**:
The process of verifying the identity of an **Account** or **User** using email and password. Passwords are hashed with argon2id. Issued by `auth-service`.
_Avoid_: sign-on, sign-in, logon

**Access token**:
A signed JWT (RS256) with a 15-minute TTL, sent in the `Authorization: Bearer` header on every private request. Claims include `sub`, `account_id`, `role`, `type`, `iat`, `exp`, `jti`. Stateless; verified by signature without a database lookup.
_Avoid_: bearer token, session token, API key

**Refresh token**:
A random opaque string, hashed and stored in the `refresh_tokens` table, with a 7-day TTL. Transported in an `HttpOnly` cookie. Single-use rotation: each refresh revokes the old token and issues a new one. Reuse detection revokes all refresh tokens for the affected account or user.
_Avoid_: session cookie, remember-me token

**Email verification**:
A mandatory step before an **Account** or **User** can access the application. A verification token is sent by email after registration; access is blocked until the token is verified.
_Avoid_: email confirmation, activation

**Soft delete**:
Marking an **Account**, **User**, or **Task** as `is_deleted = 1` without removing the row. Deactivating an account marks all its users as deleted. Soft-deleted accounts, users, and tasks cannot be accessed and are excluded from default queries.
_Avoid_: delete, remove, purge

**Auth user**:
The row used to authenticate a person: email, password hash, role, and verification state. An **Auth user** exists independently of any **User profile**.
_Avoid_: login user, credential, authentication record

**User profile**:
Optional extended details about a **User**: address, country, city, social links, bio, and phone. A **User profile** exists only after the user first saves their profile.
_Avoid_: profile details, user details, extended user info

**Username**:
A mandatory, unique username shared between the authentication and user databases. A **Username** identifies a **User** across services.
_Avoid_: handle, screen name, nickname

**Signing key**:
The RSA key pair used to sign access and refresh tokens with RS256. `auth-service` holds the private key (signs tokens); `user-service` holds the public key (verifies tokens without being able to forge them).

**Job**:
A piece of background work that an **Account** or **User** starts and then checks on until it succeeds or fails. A job and its result are visible only to whoever started it, and are kept for a short time.
_Avoid_: task, process, operation

**Export**:
A **Job** that produces a file of records for download, either all of them or only those matching the current **Filter**. It is never limited to the current **Page**. For **Task**s, an **Account** or a **User** with the `ADMIN` role exports the account's tasks, while a **User** with the `USER` role exports only the tasks assigned to them.
_Avoid_: download, dump, report

