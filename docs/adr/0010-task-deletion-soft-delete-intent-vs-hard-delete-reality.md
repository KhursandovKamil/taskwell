# Task deletion: soft delete in domain model, hard delete in current code

The domain model (`GLOSSARY.md`) defines **Soft delete** for tasks: marking a task as `is_deleted = 1` without removing the row, excluding soft-deleted tasks from default queries. Tasks are removed by soft delete, not by changing status.

The current implementation does the opposite: `TaskService.delete()` calls `taskRepository.delete(task)` — a hard delete that removes the row. The `tasks` table has no `is_deleted` column, and no soft-delete filtering exists in any repository query. The dashboard "Delete" button compounds this by dispatching `cancelTask`, which sets `status = CANCELLED` — a status the domain model declares invalid.

We record this as an open contradiction rather than choosing one approach yet. Aligning the code with the domain model (soft delete for tasks) requires: adding an `is_deleted` column to `tasks`, updating all repository queries to filter `WHERE is_deleted = FALSE`, handling cascade behavior for checklist items on soft delete, and changing the frontend delete flow to call the delete endpoint instead of setting `CANCELLED`. This is hard to reverse once data and queries are built around either assumption, and surprising because `GLOSSARY.md` and the code disagree.

## Considered options

- **Align code with GLOSSARY (soft delete for tasks)**: schema migration, query changes, frontend delete flow change. Safer data model, matches documented intent.
- **Align GLOSSARY with code (hard delete for tasks)**: update glossary to say tasks are hard-deleted. Simpler, but contradicts the existing soft-delete pattern for accounts and users.

## Consequences

- Until resolved, the dashboard "Delete" action sets `status = CANCELLED` (invalid per domain model) instead of soft-deleting.
- `CANCELLED` must be removed from the frontend regardless of which deletion approach wins.
