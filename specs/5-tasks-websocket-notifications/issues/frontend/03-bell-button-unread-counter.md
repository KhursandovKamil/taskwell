# 03: Bell button — real-time unread counter via WebSocket, cap 10+, redirect to /notifications

**What to build:** The bell button unread counter updates in real time when a new unread notification arrives via WebSocket, without a page refresh. The counter caps at "10+". Clicking the bell button redirects to the /notifications page. The counter decrements as notifications are marked read.

**Blocked by:** frontend/01

**Status:** Implemented

- [x] Unread counter increments in real time on WebSocket addNotification for unread notifications
- [x] Counter caps at "10+" and does not grow unbounded
- [x] Clicking the bell button navigates to /notifications
- [x] Counter decrements as notifications are marked read
