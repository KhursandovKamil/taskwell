# 02: Frontend scaffold & app shell

**What to build:** The turborepo frontend workspace under the `frontend/` root: `frontend/package.json` (pnpm workspace root), `frontend/pnpm-workspace.yaml`, `frontend/turbo.json` at the workspace root; `frontend/packages/design-system/` (`@ui` design-system package wrapping react-bootstrap behind the `@ui` alias: Button, Icon, Form, Form.Field, Table, ContextMenu, Dropdown, DatePicker, PageLayout, Modal, SidePopup, InputText, TextArea, …) and `frontend/packages/app/` (`@app` package: React + TypeScript SPA, Tailwind, Redux Toolkit store + Saga skeleton, axios client with `BASE_API_URL` from `.env`), dev server on port 3000.

**Blocked by:** None (can start immediately)

**Status:** Implemented

- [x] `frontend/turbo.json` + `frontend/pnpm-workspace.yaml` at workspace root; `frontend/package.json` resolves all packages with `pnpm install`
- [x] `frontend/packages/design-system/` exposes atoms and molecules only (Button, Icon, Form, Form.Field, Table, ContextMenu, Dropdown, DatePicker, PageLayout, Modal, SidePopup, InputText, TextArea); `frontend/packages/app/` imports via `@ui` alias only
- [x] `frontend/packages/app/`: React + TypeScript SPA, Tailwind CSS, Redux Toolkit store + root saga skeleton
- [x] axios client consolidated in one place, `BASE_API_URL` sourced from `.env`
- [x] `@app` dev server starts on port 3000 (served from `frontend/packages/app/`) and serves the root-route page layout
