# Notifications global scope now, account-scoped later

Notifications are currently global — not scoped to any account or user — so the feature works without authentication. When accounts and users are introduced, notifications will become scoped: an account sees notifications for tasks created or updated by itself or its users; an admin user sees the same; a user with the `USER` role sees only notifications for tasks they created or that are assigned to them. Existing global notifications will be migrated to the first created account.

We chose global scope for this iteration because it lets the notifications feature ship without waiting for auth. The trade-off is that a future migration is required to assign existing notifications to accounts/users, and the scoping rules must be applied consistently across the REST API, WebSocket push, and unread-count queries. This is hard to reverse because notification rows and client-side unread state are built around the global assumption, and surprising because a reader would reasonably expect notifications to be user-scoped from the start.

## Considered options

- **Account-scoped notifications from the start**: cleaner long-term model, but requires auth to be implemented first and blocks the notifications feature from shipping independently.
- **Global scope now, migrate later (chosen)**: ships notifications without auth; requires a future backfill/migration step when accounts arrive.

## Consequences

- Notifications work today without authentication or accounts.
- A future migration must assign existing global notifications to the first created account.
- Scoping rules (account → all its tasks' notifications; USER role → own tasks only) must be implemented consistently when auth arrives.
