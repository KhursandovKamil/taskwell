# 01: Router for dashboard and tasks table routes

**What to build:** Add a client-side router with two routes: `/` renders the new dashboard board, `/tasks` renders the existing tasks table. The app previously had no router and rendered `TasksTable` directly at the root. This is the foundation all other dashboard work depends on.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] client-side router added with `/` → dashboard and `/tasks` → tasks table
- [ ] tasks table relocated from root route to `/tasks` unchanged
- [ ] all existing table features preserved at `/tasks` (pagination, sorting, filtering, page-size selector, context menu, theming)
