# Task Management

Users create, view, update, and delete tasks through a web interface. Each task can hold checklist items but no attachments; there are no users, assignees, or authentication in this iteration.

## Language

**Task**:
A unit of work a user creates, tracks, and completes. A task has a name, an optional description, a status, creation and update timestamps, and owns zero or more **Checklist item**s.
_Avoid_: to-do, item, ticket

**Checklist item**:
A single step that belongs to a **Task**, with a title and a completed/not-completed flag. Checklist items are deleted when their **Task** is deleted; a task never outlives its items and items never exist without a task.
_Avoid_: subtask, step

**Status**:
A free-form text label on a **Task** that expresses where it is in its lifecycle (for example TODO, IN PROGRESS, DONE). A task is "completed" when its status denotes completion; there is no separate completed flag on a task.
_Avoid_: state, condition

**Completed task**:
A **Task** whose status denotes completion (conventionally DONE). Contrast with a **Checklist item**, which carries its own completed flag; completing every item does not by itself complete the **Task**.
_Avoid_: done task, finished task

**Uncompleted task**:
A **Task** that is not a **Completed task**. The default sort of the task list surfaces uncompleted tasks first.
_Avoid_: open task, pending task

**Filter**:
A saved set of criteria used to narrow the task list: a task name substring, a status, and/or a created-on date. Chosen filters persist in the browser and survive a reload; pagination and sorting live in the URL instead.
_Avoid_: search, query

**Page**:
A slice of the task list defined by a page number and a page size (10, 20, 50, or 100). The list is paginated, sortable, and filterable at the same time; default page size is 20.
_Avoid_: chunk, batch

**Theme**:
A named visual style applied to the application — one of several built-in light or dark themes — chosen by the user, persisted in the browser, and extensible through a theme registry without touching application code.
_Avoid_: skin, look, color scheme

**Audit log**:
A record of one API call: HTTP method, request URL, request payload, response status, and insertion timestamp. Every controller call is logged automatically by a cross-cutting aspect; controllers contain no logging code, and response bodies are never recorded.
_Avoid_: access log, request log, trail
