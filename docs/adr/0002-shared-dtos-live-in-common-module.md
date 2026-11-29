# Shared DTOs live in the common module

`TaskDTO` and `ChecklistItemDTO` live in `backend/common/` so any future service can reference them, while service-specific DTOs (`TaskCreateDTO`, `TaskUpdateDTO`) stay in `backend/task-service/`. All DTOs follow the `XxxDTO` naming convention.

The scaffold skill's convention limits `common/` to `BaseEntity` and `GlobalExceptionHandler`, so putting shared DTOs there is a deliberate deviation. We accepted it because the spec explicitly anticipates future services referencing `TaskDTO`, and a shared location avoids duplicating the task shape across services. The trade-off is that `common/` grows beyond its original, narrow scope, which may need revisiting as more services are added. This is hard to reverse (moving shared DTOs later touches every consumer) and surprising relative to the scaffold convention, so it is recorded here.

## Considered options

- **DTOs in each service that needs them**: avoids scope creep in `common/` but duplicates the task shape and risks divergence between services.
- **A separate shared module for DTOs only**: cleaner boundaries, but an extra module for one shared type is premature at this scale.

## Consequences

- `common/` now holds domain DTOs in addition to infrastructure (`BaseEntity`, `GlobalExceptionHandler`); future services import task DTOs from there rather than redefining them.
