# Tickets for spec `1-tasks-app`

This manifest is the SOT for ticket implementation order and blockers.
Individual ticket files (`tickets/T-*.md`) describe the task itself and may reference other tickets, but the authoritative order and blocking edges are defined here.

Ticket files live alongside this manifest at `specs/1-tasks-app/tickets/T-*.md` and are intentionally NOT modified by later runs; the manifest is the authoritative order source.

Scope key: `backend` → backend-java-spring-engineer, `frontend` → frontend-spa-engineer, `infra` → backend-java-spring-engineer, `scaffold` → both engineers in Phase 1.

| # | Ticket | Path | Scope | Depends on | Blocks |
|---|--------|------|-------|------------|--------|
| 1 | T-001 Scaffold repo structure | tickets/T-001.md | scaffold | (none) | T-002, T-003, T-004, T-011, T-013, T-022 |
| 2 | T-002 Backend common module | tickets/T-002.md | backend | T-001 | T-009, T-010 |
| 3 | T-003 Backend apigateway module | tickets/T-003.md | backend | T-001 | T-012, T-022 |
| 4 | T-004 Backend task-service module skeleton | tickets/T-004.md | backend | T-001 | T-005, T-006, T-007, T-008, T-009, T-010 |
| 5 | T-011 Frontend scaffolding | tickets/T-011.md | frontend | T-001 | T-012, T-016, T-017, T-021 |
| 6 | T-013 UI package setup (@tasks/ui) | tickets/T-013.md | frontend | T-001 | T-014, T-015 |
| 7 | T-005 Flyway migration — tasks table | tickets/T-005.md | backend | T-004 | T-009 |
| 8 | T-006 Flyway migration — checklist_items table | tickets/T-006.md | backend | T-004 | T-010 |
| 9 | T-007 Flyway migration — api_logs table | tickets/T-007.md | backend | T-004 | T-008 |
| 10 | T-008 AOP aspect — automatic endpoint logging | tickets/T-008.md | backend | T-004, T-007 | (none) |
| 11 | T-009 Task CRUD | tickets/T-009.md | backend | T-002, T-005 | T-017, T-020 |
| 12 | T-010 ChecklistItem CRUD | tickets/T-010.md | backend | T-002, T-006 | T-020 |
| 13 | T-012 Frontend Redux store + rootSaga + axios API client | tickets/T-012.md | frontend | T-003, T-011 | T-017, T-018, T-019, T-020 |
| 14 | T-014 UI atoms | tickets/T-014.md | frontend | T-013 | T-016, T-017, T-018, T-019, T-020 |
| 15 | T-015 UI molecules | tickets/T-015.md | frontend | T-013 | T-016, T-017, T-018, T-019, T-020 |
| 16 | T-016 Frontend app shell (layout, header, menu) | tickets/T-016.md | frontend | T-011, T-014, T-015 | T-017 |
| 17 | T-017 Tasks table page (pagination, sorting, filtering) | tickets/T-017.md | frontend | T-012, T-014, T-015, T-016, T-009 | T-018 |
| 18 | T-018 Filter modal (name, created date, status) | tickets/T-018.md | frontend | T-017, T-015 | (none) |
| 19 | T-019 Context menu row actions | tickets/T-019.md | frontend | T-017, T-015, T-009 | (none) |
| 20 | T-020 Create task side popup | tickets/T-020.md | frontend | T-012, T-014, T-015, T-009, T-010 | (none) |
| 21 | T-021 Frontend theming | tickets/T-021.md | frontend | T-011 | (none) |
| 22 | T-022 docker-compose.yml (local dev stack) | tickets/T-022.md | infra | T-001, T-003, T-004, T-005, T-006, T-007 | (none) |

Implementation rules:
- Phase 1 (scaffold): T-001 is executed by 1 frontend engineer + 1 backend engineer in parallel; both must report done and the project must build before Phase 2.
- Phase 2 (tickets): a ticket starts only after all its `Depends on` tickets are implemented AND reviewed. Tickets with no unmet dependencies run in parallel.
- Each engineer spawns its own matching reviewer (frontend-reviewer / backend-reviewer), fixes remarks, then reports completion to team-lead.
