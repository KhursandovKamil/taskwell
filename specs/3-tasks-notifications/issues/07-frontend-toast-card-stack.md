# 07: Frontend - toast card component & toast stack

**What to build:** Build the reusable notification card component and the toast stack that renders in the bottom-right corner. Cards: 400 × 80 px rounded corners, colors green/orange/red/blue by event type, theme-aware styling, animated show/hide, X button top-right, per-card 2-second auto-close timer starting at insert, hover suspends all timers, resume on mouse leave, max 5 stacked newest-on-top, new toast inserted on top. Closing a toast (X or auto-close) marks the notification as read.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] Notification card component (title, task id/entity id, event type color, X button, theme-aware)
- [ ] Toast stack manager (max 5, newest on top, insert at top)
- [ ] Per-card 2-second auto-close timer
- [ ] Hover suspends all auto-close timers; resume on mouse leave
- [ ] Animated show/hide
- [ ] X-close and auto-close mark notification as read (via API)
