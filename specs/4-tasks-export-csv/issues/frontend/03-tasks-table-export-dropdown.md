# 03: TasksTable Export dropdown

**What to build:** The tasks table header gains an Export dropdown next to Advanced filter, offering **All data** (every task, ignoring the current filter) and **Filtered data** (tasks matching name substring, status, created-on). Both export all matching rows ignoring pagination. While a job runs the dropdown trigger is disabled with a small spinner; a failed job shows "Some error occurred, please try again later" with Dismiss; a done job triggers the browser download and the UI returns to its normal state.

**Blocked by:** frontend 01 (Spinner), frontend 02 (queue module)

**Status:** ready-for-agent

- [ ] Export dropdown (export icon) in table header next to Advanced filter, with All data / Filtered data items
- [ ] All data ignores current filter; Filtered data sends current filter values (name, status, created-on)
- [ ] Both modes export all matching rows, never just the current page
- [ ] Dropdown trigger disabled with `<Spinner small />` while exporting
- [ ] Failed job shows "Some error occurred, please try again later" in an alert banner with Dismiss
- [ ] Done job triggers automatic browser download via `csvUrl`; UI resets after success/failure
- [ ] React Testing Library tests covering render, mode selection, disabled+spinner while running, error banner, download trigger
