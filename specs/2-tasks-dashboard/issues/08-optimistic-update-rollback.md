# 08: Optimistic update on drop with rollback

**What to build:** When a task is dropped on a column, move it optimistically as the first item in that column, then persist via `PUT /api/tasks/{id}`. Roll back on error and refetch the target column in the background to reconcile.

**Blocked by:** 05 (Drag-and-drop)

**Status:** ready-for-agent

- [ ] dropped task appears as first item in target column immediately
- [ ] `PUT /api/tasks/{id}` called to persist status change
- [ ] optimistic move rolled back on server error
- [ ] target column refetched in background after drop
