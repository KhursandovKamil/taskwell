# 02: Frontend scaffold & app shell

**What to build:** The turborepo frontend workspace: `@ui` design-system package wrapping react-bootstrap behind the `@ui` alias (Button, Icon, Form, Form.Field, Table, ContextMenu, Dropdown, DatePicker, PageLayout, Modal, SidePopup, InputText, TextArea, …) and the `@app` package (React + TypeScript SPA, Tailwind, Redux Toolkit store + Saga skeleton, axios client with `BASE_API_URL` from `.env`), dev server on port 3000.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `turbo.json` + `pnpm-workspace.yaml` at workspace root; `pnpm install` resolves all packages
- [ ] `@ui` package exposes atoms and molecules only (Button, Icon, Form, Form.Field, Table, ContextMenu, Dropdown, DatePicker, PageLayout, Modal, SidePopup, InputText, TextArea); `@app` imports via `@ui` alias only
- [ ] `@app` package: React + TypeScript SPA, Tailwind CSS, Redux Toolkit store + root saga skeleton
- [ ] axios client consolidated in one place, `BASE_API_URL` sourced from `.env`
- [ ] `@app` dev server starts on port 3000 and serves the root-route page layout
