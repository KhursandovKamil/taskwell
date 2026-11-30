# 04: Per-column pagination via Intersection Observer

**What to build:** Each column loads more tasks independently when the user scrolls to the bottom of that column, using an Intersection Observer. Each column paginates on its own; scrolling one column does not affect the others.

**Blocked by:** 03 (Parallel column loading)

**Status:** ready-for-agent

- [ ] Intersection Observer at the bottom of each column's task list
- [ ] scrolling to bottom of a column triggers loading the next page for that column only
- [ ] each column maintains its own page state independently
