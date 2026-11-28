# 07: Create-task side popup

**What to build:** An animated side popup anchored 500px from the right border, opened from the header `+Create task` button. Fields for name, description, and checklist items (add/remove). TanStack Form with required-field validation on the frontend; submission calls `POST /api/tasks` (backend validation already enforced in ticket 04). All code lives in `frontend/packages/app/src/`.

**Blocked by:** 04 (Tasks CRUD API), 05 (Header shell)

**Status:** ready-for-agent

- [ ] clicking `+Create task` opens an animated side popup anchored 500px from the right border (`frontend/packages/app/src/`)
- [ ] popup fields: name, description, checklist items (add/remove items)
- [ ] TanStack Form owns the form state; required-field validation shows before submit
- [ ] submitting valid form calls `POST /api/tasks`; created task appears in the table (ticket 06)
- [ ] invalid submission blocked client-side; backend rejects invalid data regardless (ticket 04 validation)
