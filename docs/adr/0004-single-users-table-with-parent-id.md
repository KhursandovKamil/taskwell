# Single `users` table with `parent_id` for accounts and users

Accounts and users are stored in the same `users` table. A row with `parent_id IS NULL` is an **Account** (role `OWNER`); a row with `parent_id` set to an account's `id` is a **User** (role `ADMIN` or `USER`). An account's `id` doubles as its `account_id` for scoping tasks and other resources.

We chose this over separate `accounts` and `users` tables because it makes cross-account isolation trivial: every repository query filters `WHERE account_id = ?`, and the caller's `account_id` comes from the JWT claim without a join. It also avoids a separate account-creation step — signup creates the account row directly.

The trade-off is that the table mixes two distinct domain concepts, and columns relevant only to users (role, password hash for member login) are nullable or ignored for account rows. This is hard to reverse because data and queries are built around the single-table assumption, and surprising because readers expect accounts and users to be separate entities.

## Considered options

- **Separate `accounts` and `users` tables with a foreign key**: cleaner domain separation, but every cross-account check requires a join, and the "account logs in directly" requirement means accounts need credentials too, duplicating auth columns.
- **Accounts as users with a flag column**: similar to the chosen approach but with an explicit `is_account` boolean instead of inferring from `parent_id IS NULL`. Rejected as redundant information.

## Consequences

- Account and user rows share columns: `email`, `password_hash`, `first_name`, `last_name`, `is_verified`, `is_deleted`, `is_hidden`.
- Role column distinguishes `OWNER` (account rows only) from `ADMIN`/`USER` (user rows only).
- Tasks reference `account_id` (the account root's id) and optionally `assignee_id` (a user row in the same account).
