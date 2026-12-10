## Problem Statement

Users have no way to create, view, update, or delete tasks through a web interface. There is no task management application in place, and users need a responsive SPA where they can see a list of tasks, filter and sort them, paginate through results, switch between light and dark themes, and manage tasks via a side popup. Tasks may contain checklist items but no attachments. All API calls must be audited automatically (HTTP method, request URL, payload, timestamp — no response body) without per-endpoint code. Authentication, users, assignees, kanban dashboards, reports, CSV export, notifications, and bulk actions are deferred to later iterations.

## Solution

A single-page application (React SPA, TypeScript) backed by a Java/Spring Boot microservice architecture. The frontend serves a tasks table at the root route with pagination, sorting, and filtering (by name, created date, status), a page-size selector (10/20/50/100, default 20), dark/light mode with theme persistence in `localStorage`, and a `+Create task` button that opens an animated side popup anchored 500px from the right border for creating tasks with name, description, and checklist items. Table rows expose a context menu (Mark completed / View / Edit / Delete with confirmation). Default sorting puts uncompleted tasks first, then by name. Filters are persisted to `localStorage`; pagination and sorting may be passed as optional URL query params. The backend exposes REST controllers with Jakarta Validation, one PostgreSQL per service (each with its own audit log table), Flyway migrations, and a global Spring AOP `@Around` aspect that automatically logs every controller call without controller awareness. CORS is handled at the gateway level only.

## User Stories

1. As a user, I want to see a table of tasks at the root route, so that I can view all my tasks at a glance.
2. As a user, I want the tasks table to show columns for name, created on, updated on, and status, so that I can identify each task and its current state.
3. As a user, I want tasks to be paginated with a default page size of 20, so that the table remains performant and readable with many tasks.
4. As a user, I want to choose a page size of 10, 20, 50, or 100 via a selector, so that I can control how many tasks appear per page.
5. As a user, I want to sort the tasks table, so that I can order tasks by name, created date, updated date, or status.
6. As a user, I want the default sort order to show uncompleted tasks first, then by name, so that pending work is prioritized.
7. As a user, I want to filter tasks by name, created date, and status via a separate modal, so that I can narrow down the list to what matters to me.
8. As a user, I want my chosen filter to be stored in `localStorage`, so that it persists across page reloads.
9. As a user, I want pagination and sorting to be available as optional URL query params (`?page=`, `?size=`, `?sort=`), so that I can share or bookmark specific table states.
10. As a user, I want the table to return to page 1 with size 20 by default when no params are present, so that the initial view is consistent.
11. As a user, I want a `+Create task` button in the header (top right), so that I can add a new task.
12. As a user, I want clicking `+Create task` to open an animated side popup anchored 500px from the right border, so that I can create a task without leaving the page.
13. As a user, I want the create-task popup to have fields for name, description, and checklist items, so that I can capture all task details in one place.
14. As a user, I want a menu icon in the top left of the header, so that I can access global navigation.
15. As a user, I want to right-click a table row to open a context menu, so that I can act on a specific task quickly.
16. As a user, I want the context menu to offer Mark completed, View, Edit, and Delete (with confirmation), so that I can manage individual tasks from the table.
17. As a user, I want delete to require confirmation, so that I do not accidentally remove a task.
18. As a user, I want tasks to support checklist items, so that I can break a task into smaller steps.
19. As a user, I want no attachment support on tasks (deferred), so that the scope stays focused on text-based task tracking.
20. As a user, I want required-field validation on the frontend, so that I receive immediate feedback before submitting invalid data.
21. As a user, I want required-field validation on the backend, so that invalid data is rejected even if frontend validation is bypassed.
22. As a user, I want the UI to be responsive, so that I can use the application on different screen sizes.
23. As a user, I want dark and light mode support, so that I can choose a comfortable visual theme.
24. As a user, I want additional themes available (Nord, Solarized dark, Dracula, Rose Pine moon for dark; Solarized light for light), so that I can customize the appearance.
25. As a user, I want my selected theme stored in `localStorage`, so that my theme preference persists across sessions.
26. As a user, I want the application to support adding more themes in the future, so that the theming system can grow without rework.
27. As a developer, I want every API endpoint call logged to the database (HTTP method, request URL, request payload, inserted_on timestamp, no response body), so that I have an audit trail of all traffic.
28. As a developer, I want endpoint logging to happen automatically via a global AOP aspect, so that any new endpoint is logged without per-endpoint code.
29. As a developer, I want controllers to be unaware of logging, so that logging is a cross-cutting concern kept separate from business logic.
30. As a developer, I want CORS configured at the gateway level only, allowing `localhost:3000`, so that cross-origin concerns are centralized.
31. As a user, I want no authentication, users, or assignees in this iteration (deferred to a later task), so that the initial release focuses on core task management.
32. As a user, I want no kanban dashboard, reports, CSV export, notifications, or bulk actions in this iteration (all deferred), so that scope remains controlled.

## Implementation Decisions

- **Frontend**: React SPA with TypeScript; no Vite, no Next.js (plain React SPA).
- **Frontend build**: turborepo (`turbo.json` + `pnpm-workspace.yaml`) per frontend project scaffold conventions.
- **Frontend port**: 3000 by default.
- **Frontend state**: Redux Toolkit with Redux Saga.
- **Frontend API client**: axios, with `BASE_API_URL` sourced from `.env`, consolidated in a single place for all calls.
- **Frontend forms**: TanStack Form, owned by the UI package.
- **Styling**: Tailwind CSS; the UI package may use it internally, the application uses no custom styles by default, and page-specific unique pages may use Tailwind directly.
- **UI package**: A shared design system wrapping react-bootstrap internally; the application imports only atoms and molecules via the `@ui` alias (Button, Icon, Form, Form.Field, Table, ContextMenu, Dropdown, DatePicker, PageLayout, Modal, SidePopup, InputText, TextArea); no `CreateTaskPopup` component — the application composes `SidePopup` itself.
- **Themes**: Application-owned theming (not owned by the UI package); separate CSS files per theme; `useTheme()` hook and `ThemeProvider` at application level; `localStorage` persistence today with a future path to DB-backed per-user profiles that is transparent to the application.
- **Backend**: Java 27, Spring Boot 4.1.2+, Maven, multi-module layout (common module, API gateway, task service).
- **Backend modules**: common, apigateway (Spring Cloud Gateway), task-service.
- **Databases**: One PostgreSQL per service; each service owns its own audit log table.
- **Migrations**: Flyway, versioned SQL migration scripts per service.
- **Endpoint logging**: Global Spring AOP `@Around` aspect intercepting all controller methods automatically; controllers are unaware; logs method, request URL, request payload, status, inserted_on timestamp; no response body logged.
- **CORS**: Gateway level only; allows `localhost:3000`.
- **Local development**: Docker Compose with PostgreSQL per service, gateway on port 8080, task-service on port 8081, on a shared network.
- **Ports**: frontend dev server 3000; API gateway 8080; task-service 8081; future services 8082+. Frontend calls the gateway, which routes `/api/tasks` to task-service.
- **Repository layout**:
  - **Backend root**: `backend/` — Maven multi-module reactor: `backend/pom.xml` (super POM aggregating `common`, `apigateway`, `task-service`), `backend/common/`, `backend/apigateway/`, `backend/task-service/`, plus `backend/docker-compose.yml`. All `mvn` commands run from `backend/`.
  - **Frontend root**: `frontend/` — turborepo workspace: `frontend/package.json`, `frontend/pnpm-workspace.yaml`, and `frontend/turbo.json` at the workspace root; `frontend/packages/design-system/` is the `@ui` design-system package and `frontend/packages/app/` is the `@app` React SPA. The `@app` dev server serves port 3000; all `pnpm`/`turbo` commands run from `frontend/`.
- **Database schema**: `tasks` table (id PK, name, description, status, inserted_on, updated_on); `checklist_items` table as a separate relational table (no JSONB) with id PK, task_id FK (cascade delete), title, is_completed, inserted_on, updated_on; audit log table (id PK, method, request_url, request_payload, status, inserted_on; no response body).
- **DTOs**: Shared DTOs (e.g. `TaskDTO`) live in the common module because future services will reference them; service-specific DTOs (e.g. `TaskCreateDTO`) live in the task-service module; naming follows `XxxDTO` convention (not `XxxResponseDTO`).
- **Controllers**: `@RestController` with `@GetMapping`/`@PostMapping`/`@PutMapping`/`@DeleteMapping`; Jakarta Validation (`@Valid`, `@NotBlank`, `@Size`).
- **Open flags**: whether shared DTOs belong in `common/` given that the scaffold skill limits `common/` to BaseEntity and GlobalExceptionHandler.

## Testing Decisions

- Test only external behavior, not implementation details.
- Frontend: unit tests for logic and shared utilities/selectors reused across modules; not for one-off presentational components or private helpers covered by their parent's tests.
- Backend: JUnit 5 with MockMvc for controller, service, and repository layers.
- Testing seams should be at the highest possible point; existing seams are preferred over new ones, and the ideal number of seams across the codebase is one.

## Out of Scope

- Authentication, users, and assignees (deferred to a later iteration).
- Kanban dashboard (deferred).
- Reports, CSV export, notifications, and bulk actions (all deferred).
- Attachments on tasks (no attachment support in this iteration).

## Further Notes

- The spec is sourced from a single requirements document; other requirements documents in the same source directory are future iterations and are not in scope.
- Nothing has been created or edited beyond this spec file; awaiting review before implementation begins.
