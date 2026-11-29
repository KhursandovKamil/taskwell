# Task status as a free-form string

`Task.status` is a `VARCHAR(50)` column with no check constraint or enum, defaulting to `TODO`. The domain and code refer to canonical values (TODO, IN PROGRESS, DONE), but nothing in the schema or the JPA entity enforces them.

We chose a free-form string instead of a database enum or a Java `enum` so new statuses can be introduced by application code alone, without a schema migration. The trade-off is reduced type safety: invalid status values can be persisted, and "completed" is implied by convention (status equals DONE) rather than by a dedicated flag. This is hard to reverse because stored data and the default sort ("uncompleted first") depend on the string values, and it is surprising because a reader would reasonably expect a constrained status field.

## Considered options

- **Java enum mapped to a `VARCHAR` column**: type-safe and self-documenting, but adding a status requires a migration and a redeploy, and the free text default (`TODO`) still needs handling.
- **Database check constraint / enum type**: enforces valid values at the storage level, but is the hardest to reverse and couples the schema tightly to a fixed lifecycle.

## Consequences

- Any component that decides whether a task is "completed" must compare against the canonical string value (DONE) and must tolerate unknown statuses gracefully.
- Sorting "uncompleted first" cannot rely on alphabetical ordering of the status strings alone.
