# 01: Shared `@WhereNotDeleted` soft-delete filter in `common`

**What to build:** A reusable `@WhereNotDeleted` annotation in the `common` module that auto-appends `is_deleted = false` to every query run against a soft-deletable entity. Additive only: it compiles into `common` and can be referenced by `user-service` and `task-service`, but no entity is annotated yet, so existing queries and behavior are unchanged.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `@WhereNotDeleted` annotation exists in `common` and compiles
- [ ] Both `user-service` and `task-service` can reference the annotation from `common`
- [ ] Existing `user-service` and `task-service` tests still pass (no behavior change)
