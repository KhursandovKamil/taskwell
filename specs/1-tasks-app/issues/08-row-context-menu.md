# 08: Row context menu

**What to build:** Right-clicking a table row opens a context menu offering Mark completed, View, Edit, and Delete (Delete with confirmation). Each action is wired to the corresponding update/get/delete endpoint from ticket 04. All code lives in `frontend/packages/app/src/`.

**Blocked by:** 04 (Tasks CRUD API), 06 (Tasks table)

**Status:** ready-for-agent

- [ ] right-click on a table row opens a context menu at the cursor (`frontend/packages/app/src/`)
- [ ] Mark completed flips the task status via the update endpoint
- [ ] View opens a read-only task detail (get endpoint)
- [ ] Edit pre-fills the create-task form; submit persists via the update endpoint
- [ ] Delete requires explicit confirmation before calling the delete endpoint
