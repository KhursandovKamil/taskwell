# Spec: Task 1 — Base Functionality (`../../todo/1-tasks-app.txt`)

**Project:** taskwell  
**Status:** Draft — pending review  
**Source:** `../../todo/1-tasks-app.txt` (only this file; other `../../todo/*.txt` are future iterations)
**Tickets:** `tickets.md` (manifest at `specs/1-tasks-app/tickets.md`; ticket files at `tickets/T-*.md` alongside it)

---

## 1. Goals

Build base functionality: an SPA with a tasks table at `/` and (later) a dashboard.

Features:
- Tasks table: pagination, sorting, filtering (page size selector 10/20/50/100, default 20)
- Columns: name, created on, updated on, status
- Filter support via separate modal by name, created date, status
- Dark/light mode support; ability to add more themes in the future
- Themes: Light (Solarized light), Dark (Nord, Solarized dark, Dracula, Rose Pine moon)
- Selected theme stored in `localStorage`
- Responsive UI
- Selected filter stored in `localStorage`
- Table row actions: mark as completed, view, edit, delete (with confirmation) via context menu
- Default sorting: uncompleted first, then name
- Log all endpoint calls in the database (HTTP method, request URL, payload, inserted_on timestamp; **no response body**); any new endpoint added must log automatically without per-endpoint code
- Main layout: header `"+Create task"` button (top right) opens side popup (500px from right border, animated) with fields: name, description, checklist items; menu icon top left
- Tasks may have checklist items; no attachments
- Validation for required fields on frontend and backend
- No ability to assign users (deferred to Task 3)

Non-goals (deferred to later iterations):
- Authentication, users, assignees (`../../todo/3-tasks-users.txt`)
- Kanban dashboard (`../../todo/2-tasks-dashboard.txt`)
- Reports (`../../todo/4-tasks-report.txt`), CSV export (`../../todo/5-tasks-export.txt`), notifications (`../../todo/6-tasks-notifications.txt`), bulk actions (`../../todo/7-tasks-bulk-actions.txt`)

---

## 2. Architecture & tech stack

| Layer | Decision |
|-------|----------|
| Repo layout | Single repo: `./frontend/`, `./backend/`, `./ui/` (root), shared specs/ADRs at root `./` |
| Frontend | React SPA, TypeScript, **no Vite**, no Next.js (plain React SPA) |
| Frontend build | `rspack.config.js` (per `frontend-spa-scaffold`) — flagged for review |
| Frontend port | 3000 (default) |
| Frontend state | Redux Toolkit + Redux Saga |
| Frontend API client | axios, `BASE_API_URL` from `.env`, single place for all calls |
| Frontend forms | TanStack Form (declared on `@ui` package) |
| Styling | Tailwind CSS (`@ui` may use it internally); app uses no custom styles by default; page-specific unique pages may use Tailwind |
| UI package | `@tasks/ui` at root `./ui/`, wraps **react-bootstrap** internally; app imports atoms/molecules only via `@tasks/ui`; `@ui` exports: Button, Icon, Form, Form.Field, Table, ContextMenu, Dropdown, DatePicker, PageLayout, Modal, SidePopup, InputText, TextArea; **no** `CreateTaskPopup` — app wraps `SidePopup` itself |
| Themes | **App owns theming**, not `@ui`. Separate CSS files per theme; `useTheme()` + `ThemeProvider` at app level; `localStorage` today, DB-from-user-profile tomorrow — app-transparent |
| Backend | Java 27, Spring Boot 4.1.2+, Maven, multi-module per `backend-project-scaffold` |
| Backend modules | `common/`, `apigateway/` (Spring Cloud Gateway), `services/task-service/` |
| Databases | **One PostgreSQL per service**, each with its own `api_logs` table |
| Migrations | Flyway, `src/main/resources/db/migration/V1__*.sql` per service |
| Endpoint logging | Global Spring AOP `@Around` intercepting **all** controller methods automatically; controllers unaware; logs `method`, `request_url`, `request_payload`, `status`, `inserted_on` — **no response body** |
| CORS | Gateway level only; allows `localhost:3000` |
| Local dev | `docker-compose.yml` at `./backend/`: PostgreSQL per service, gateway:8080, task-service:8081, network |

---

## 3. Ports

| Service | Port |
|---------|------|
| Frontend dev server | 3000 |
| API Gateway (`apigateway`) | 8080 |
| `task-service` | 8081 |
| Future services | 8082+ |

Frontend `.env`: `BASE_API_URL=http://localhost:8080` (calls gateway). Gateway routes `/api/tasks` → task-service:8081.

---

## 4. Backend schema (task-service database)

**`tasks`**
- `id` PK, `name`, `description`, `status`, `created_on`, `updated_on`

**`checklist_items`** (separate table, **no JSONB**)
- `id` PK, `task_id` FK → `tasks.id` (cascade delete), `title`, `is_completed`, `created_on`, `updated_on`

**`api_logs`** (per service)
- `id` PK, `method`, `request_url`, `request_payload`, `status`, `inserted_on` — no response body

---

## 5. DTOs

Per `backend/dto` skill conventions (`XxxDTO`, not `XxxResponseDTO`):

- `backend/common/dto/` — shared DTOs: `TaskDTO` (id, name, description, status, created_on, updated_on), checklist-item DTO — shared because future `user-service` will reference task DTOs for assignment
- `backend/services/task-service/dto/` — `TaskCreateDTO` only (service-specific)
- Controllers: `@RestController`, `@GetMapping`/`@PostMapping`/`@PutMapping`/`@DeleteMapping`, Jakarta Validation (`@Valid`, `@NotBlank`, `@Size`)

---

## 6. Directory structure

```
taskwell/
├── specs/
│   └── 1-tasks-app/spec.md          # this file
├── frontend/                    # spa-scaffold (React SPA, flat structure)
│   ├── package.json
│   ├── rspack.config.js
│   ├── tsconfig.json            # aliases: @, @app, @config, @modules, @store, @ui, @sagas, @slices, @utils
│   ├── .env                     # BASE_API_URL=http://localhost:8080
│   ├── .eslintrc.json
│   ├── .prettierrc
│   ├── src/
│   │   ├── index.tsx
│   │   ├── App.tsx
│   │   ├── app/                 # shell layout
│   │   ├── modules/             # feature domains (tasks)
│   │   ├── store/               # Redux store, rootSaga, slices, API client
│   │   ├── ui/                  # thin re-export layer over @tasks/ui
│   │   ├── utils/
│   │   └── config/
│   ├── public/
│   └── tests/
├── ui/                          # @tasks/ui design system (root, reusable)
│   ├── package.json             # name: @tasks/ui
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── src/
│       ├── atoms/               # Button, Icon, InputText, TextArea, Form, Form.Field
│       ├── molecules/           # Table, ContextMenu, Dropdown, DatePicker, PageLayout, Modal, SidePopup
│       └── index.ts             # barrel exports
└── backend/                     # backend-project-scaffold (Maven multi-module)
    ├── pom.xml                  # super pom: Spring Boot 4.1.2, Java 27
    ├── common/
    │   ├── pom.xml
    │   └── src/main/java/com/tasks/common/
    │       ├── BaseEntity.java
    │       ├── GlobalExceptionHandler.java
    │       └── dto/               # shared DTOs (TaskDTO, etc.)
    ├── apigateway/              # Spring Cloud Gateway, port 8080
    │   ├── pom.xml
    │   └── src/main/java/com/tasks/apigateway/
    ├── services/
    │   └── task-service/        # port 8081
    │       ├── pom.xml
    │       └── src/main/java/com/tasks/service/
    │           ├── controller/
    │           ├── service/
    │           ├── repository/
    │           ├── entity/
    │           ├── dto/           # TaskCreateDTO only
    │           └── exception/
    ├── docker-compose.yml       # PostgreSQL per service, gateway:8080, task-service:8081, network
    └── AGENTS.md                # project conventions
```

---

## 7. Frontend behavior details

- Route `/`: tasks table with pagination, sorting, filtering
- Filters persisted to `localStorage`; defaults used when absent (not passed to URL); `/` returns page 1, size 20 by default
- Pagination/sorting as URL query params optional (`?page=1&size=20&sort=name,asc`)
- Table row: context menu (intercept `contextmenu`, prevent default) with: Mark completed / View / Edit / Delete-with-confirmation
- Header `"+Create task"` button top right → animated side popup (500px from right border) with fields: name, description, checklist items
- Menu icon top left
- `Table` and `ContextMenu` imported from `@tasks/ui`; app does not declare these itself

---

## 8. Open flags needing confirmation before build

1. **rspack**: `frontend-spa-scaffold` prescribes `rspack.config.js`, but an earlier rule said rspack/webpack only for existing projects. Acceptable here since frontend is based on that skill?
2. **`common/` DTOs**: `backend-project-scaffold` skill says `common/` holds only BaseEntity + GlobalExceptionHandler (no domain DTOs). This spec puts shared DTOs (`TaskDTO`) in `common/dto/` per your Q29 instruction — confirm override?

---

**Nothing created or edited beyond this spec file.** Awaiting your review.
