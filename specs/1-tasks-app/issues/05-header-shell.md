# 05: Header shell

**What to build:** The responsive application header: a menu icon in the top left and a `+Create task` button in the top right, sitting above the root-route page layout. Clicking `+Create task` opens the create-task popup (ticket 07); the header itself does not own task logic. All code lives in `frontend/packages/app/src/`.

**Blocked by:** 02 (frontend scaffold)

**Status:** ready-for-agent

- [ ] responsive header renders at root route: menu icon top-left, `+Create task` button top-right (`frontend/packages/app/src/`)
- [ ] `+Create task` button wired to open the create-task side popup (ticket 07 integration)
- [ ] root-route page layout hosts the tasks table below the header
- [ ] header adapts to different screen sizes
