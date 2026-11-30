# 02: Backend - notification DB schema & REST API

**What to build:** Create the notifications table in `notification-service` via Flyway: `id`, `entity_type`, `entity_id`, `is_read`, `inserted_on`, `updated_on`, `title`, `message` (optional), `url` (optional). Implement REST endpoints: `GET /notifications` (paginated, optional read/unread filter), `PATCH /notifications/{id}/read`, `PATCH /notifications/bulk/read`, `PATCH /notifications/bulk/unread`, `PATCH /notifications/bulk/delete`. Shared DTOs follow `XxxDTO` naming; shared DTOs live in `common` if referenced by multiple services, otherwise service-specific.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Flyway migration creates notifications table
- [ ] `GET /notifications` returns paginated notifications ordered by `inserted_on desc`
- [ ] `GET /notifications` supports read/unread filter
- [ ] `PATCH /notifications/{id}/read` marks a single notification as read
- [ ] `PATCH /notifications/bulk/read` accepts a list of IDs
- [ ] `PATCH /notifications/bulk/unread` accepts a list of IDs
- [ ] `PATCH /notifications/bulk/delete` accepts a list of IDs
- [ ] Global exception handler covers not-found and validation errors
