# Unified page sizes across all modules

All paginated lists (tasks table, notifications list, and any future module) share one canonical set of page-size options: `10, 20, 50, 100, 200`, with a default of `20`. The constants live in a shared location (`frontend/packages/app/src/consts/pagination.ts`) and are consumed by both the tasks and notifications modules.

We chose unification over per-module page sizes because a user expects consistent pagination behavior wherever a list appears. The trade-off is that the notifications module gains a `200` option it may not need, and future modules cannot easily opt out of the shared set without diverging from the convention. This is hard to reverse because filter state and URL query params (`?size=`) are persisted in `localStorage` and bookmarks — changing the canonical set later would break stored preferences and invalidate existing URLs. It is surprising because a reader might reasonably expect each module to define its own page sizes.

## Considered options

- **One shared page-size set (chosen)**: consistent UX, single source of truth, but future modules are coupled to the same options.
- **Per-module page sizes**: each module defines its own options, but users face inconsistent behavior and constants are duplicated.

## Consequences

- `DEFAULT_PAGE_SIZE = 20` and `PAGE_SIZE_OPTIONS = [10, 20, 50, 100, 200]` are defined once and reused everywhere.
- Tasks and notifications modules share the same pagination UI and behavior.
- No shared pagination component exists yet (noted as a gap); each module renders its own pagination controls.
