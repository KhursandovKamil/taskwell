# 09: Frontend - /notifications page

**What to build:** Create the `/notifications` page with a paginated list of all notifications (reusing the toast notification card component), ordered `inserted_on desc`, default page size 20 with options 10/20/50/100/200, filter Read/Unread above the list, visual distinction between read/unread items, per-item mark-as-read toggle, multiselect checkboxes with bulk Read/Unread/Delete actions. Router route added for `/notifications`.

**Blocked by:** 06, 07

**Status:** Implemented

- [x] `/notifications` route added to router
- [x] Notifications list page with reused card component
- [x] Pagination (default 20, options 10/20/50/100/200)
- [x] Order by `inserted_on desc`
- [x] Filter Read/Unread above the list
- [x] Read/unread visual distinction
- [x] Per-item mark-as-read toggle
- [x] Multiselect with bulk Read/Unread/Delete
