# 02: Role scoping and Filtered data

**What to build:** A `USER` who exports receives only the **Task**s assigned to them, and anyone can start a `FILTERED` **Export** that applies the same name, status and created-on **Filter** as the task list.

Start by extracting the filter rules from the task list so the list and the export share them.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] An **Account** and an `ADMIN` get all of the account's **Task**s; a `USER` gets only those whose assignee is that user
- [ ] `FILTERED` accepts optional `name`, `status` and `insertedOn` and matches the task list's results for them
- [ ] `ALL` applies no **Filter**
- [ ] Soft-deleted **Task**s are excluded in both modes
- [ ] The task list is unchanged and still shows a `USER` the whole account
- [ ] HTTP tests cover each role, both modes and isolation between accounts
