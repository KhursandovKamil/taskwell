# 01: Export from the tasks table

**What to build:** A user picks **All data** or **Filtered data** from an **Export** dropdown next to **Advanced filter**, keeps working, and the CSV downloads by itself when ready, even if they have left the tasks page.

A reusable `queue` module, not tied to tasks, holds the job API calls, slice and saga; the caller supplies the resource and job type. Build against the spec's API contract with the API client mocked. A live demo needs backend 01, and **Filtered data** needs backend 02.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The dropdown is built from the design system's dropdown, has an export icon, and offers **All data** and **Filtered data**
- [ ] **All data** sends `ALL`; **Filtered data** sends `FILTERED` with the current filter values
- [ ] The status is polled every 2 seconds
- [ ] While an export runs, the control is disabled and shows the new design system `Spinner` in its `small` form
- [ ] The saga is app-wide: an export finishes after the table is unmounted, and the control still shows it on return
- [ ] The file is fetched with the API client (so the access token is sent), then saved with the name from `Content-Disposition`
- [ ] The control is usable again after success
- [ ] A `failed` job or a failed start stops the spinner and re-enables the control
- [ ] Tests use the real store and saga with only the API client mocked
