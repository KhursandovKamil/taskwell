# 06: Frontend - notifications module scaffold (types, api, slices, sagas)

**What to build:** Scaffold the `notifications` module under `src/modules/notifications/` with `_types`, `_api`, `_slices`, `_sagas`, `_ui`, `_consts` subdirectories following the existing module convention. Define notification DTO types, API client functions (fetch list, mark read, bulk read/unread/delete), Redux slice with read/unread state, and sagas for fetching and WebSocket-driven pushes.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Module directory structure created (`_types`, `_api`, `_slices`, `_sagas`, `_ui`, `_consts`)
- [ ] Notification DTO types defined
- [ ] API client functions for notifications endpoints
- [ ] Redux slice with items, pagination, filters, read/unread state
- [ ] Sagas for fetch notifications and WebSocket message handling
- [ ] Module registered in root store and root saga
