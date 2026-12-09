# 07: Delete task with confirmation

**What to build:** Deleting a task calls `DELETE /api/tasks/{id}` and removes it from the board. Requires a confirmation dialog before the API call is made.

**Blocked by:** 05 (Drag-and-drop)

**Status:** Implemented

- [x] delete action available on task cards
- [x] confirmation dialog before deleting
- [x] deleted task removed from board after confirmation
- [x] task deleted via existing `DELETE /api/tasks/{id}` API
