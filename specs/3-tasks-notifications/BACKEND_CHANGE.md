# Backend Changes — Notifications Feature

**Source:** `specs/3-tasks-notifications/issues/03-backend-task-service-kafka-aspect.md`  
**Status:** ✅ Implemented (task-service Kafka event publishing aspect)

This document summarizes the backend changes a frontend engineer needs to know to proceed with frontend tasks (toast notifications, bell counter, `/notifications` page, WebSocket integration).

---

## 1. Architecture Overview

```
task-service (port 8081)
  ├─ publishes task CUD events → Kafka topic `notifications`
  └─ no endpoint changes (aspect is controller-unaware)

Kafka broker (port 9092)
  └─ topic: `notifications`

notification-service (port 8082)
  ├─ consumes Kafka `notifications` topic
  ├─ persists notifications to `notifications_db` (PostgreSQL 5432)
  ├─ exposes REST API at `/api/notifications`
  └─ pushes new notifications via WebSocket (through apigateway, port 8080)

apigateway (port 8080)
  └─ WebSocket route to notification-service
```

---

## 2. New Kafka Event (produced by task-service)

**Topic:** `notifications`

**Payload** (`com.taskwell.notification.dto.NotificationEvent`):

| Field | Type | Description |
|-------|------|-------------|
| `entityType` | `String` | Always `"task"` for this iteration |
| `entityId` | `Long` | Task ID |
| `title` | `String` | Task name |
| `message` | `String` | Task description |
| `url` | `String` | e.g. `/api/tasks/{id}` |

Event types emitted by `TaskEventAspect` (task-service):
- `task.created` — on successful `POST` (2xx)
- `task.updated` — on successful `PUT` (2xx)
- `task.deleted` — on successful `DELETE` (2xx)

**Key design notes:**
- The aspect is **controller-unaware**: no per-endpoint code, new endpoints are covered automatically.
- Events are emitted **only on successful (2xx) responses**. Failed operations (404, 500, etc.) produce no Kafka event.
- For deletes, the task ID is extracted from method arguments before the delete proceeds.

---

## 3. REST API (notification-service)

**Base path:** `/api/notifications`  
**Service URL:** `http://localhost:8082/api/notifications`  
**Gateway URL (frontend):** `http://localhost:8080/api/notifications` (via apigateway)

### Endpoints

| Method | Endpoint | Description | Request | Response |
|--------|----------|-------------|---------|----------|
| `GET` | `/api/notifications` | Paginated list, optional read/unread filter | `?isRead=true\|false&page=0&size=20` | `Page<NotificationDTO>` |
| `PATCH` | `/api/notifications/{id}/read` | Mark single notification as read | — | `NotificationDTO` (200) or 404 |
| `PATCH` | `/api/notifications/bulk/read` | Mark multiple as read | `BulkNotificationRequest` | 204 No Content |
| `PATCH` | `/api/notifications/bulk/unread` | Mark multiple as unread | `BulkNotificationRequest` | 204 No Content |
| `PATCH` | `/api/notifications/bulk/delete` | Delete multiple | `BulkNotificationRequest` | 204 No Content |

### DTO: NotificationDTO

```json
{
  "id": 1,
  "entityType": "task",
  "entityId": 42,
  "isRead": false,
  "insertedOn": "2026-12-01T08:00:00",
  "updatedOn": "2026-12-01T08:00:00",
  "title": "Task name",
  "message": "Task description",
  "url": "/api/tasks/42"
}
```

### DTO: BulkNotificationRequest

```json
{ "ids": [1, 2, 3] }
```

### Pagination

| Constant | Value |
|----------|-------|
| Default page size | `20` |
| Available page sizes | `10, 20, 50, 100, 200` |

These constants are shared between tasks and notifications modules — define once, consume everywhere.

---

## 4. WebSocket (frontend transport)

**Transport:** WebSocket through the apigateway (port 8080)  
**Environment variable:** `WS_BASE_URL` pointing at the gateway (e.g. `ws://localhost:8080`)

**Purpose:** Push new notifications to the frontend in real time so toasts and the bell counter update without page refresh.

**What the frontend should do:**
- Open a WebSocket connection at `WS_BASE_URL` + the notification WebSocket path
- Listen for incoming `NotificationEvent` (or `NotificationDTO`) messages
- On new message: add toast to stack, increment unread counter, append to `/notifications` list
- No polling, no server-sent events

> **Note:** The WebSocket route configuration in the apigateway may still be pending — check `backend/apigateway/src/main/resources/application.yaml` for the exact WebSocket endpoint path before implementing the frontend connection.

---

## 5. Ports & Service Locations

| Service | Port | Purpose |
|---------|------|---------|
| apigateway | 8080 | REST + WebSocket entry point for frontend |
| task-service | 8081 | Task CRUD; publishes Kafka events |
| notification-service | 8082 | Notification REST API, Kafka consumer, DB |
| PostgreSQL (taskwell) | 5432 | task-service database |
| PostgreSQL (notifications_db) | 5432 | notification-service database |
| Kafka | 9092 | Event bus between task-service and notification-service |

---

## 6. What Changed in task-service

### Files created
- `backend/task-service/src/main/java/com/taskwell/task/kafka/TaskNotificationEvent.java` — Kafka event DTO (record)
- `backend/task-service/src/main/java/com/taskwell/task/kafka/TaskEventProducer.java` — `@Service` wrapping `KafkaTemplate` to publish to `notifications` topic
- `backend/task-service/src/main/java/com/taskwell/task/kafka/TaskEventAspect.java` — `@Aspect` intercepting controller CUD methods, emits events only on successful (2xx) responses
- `backend/task-service/src/test/java/com/taskwell/task/kafka/TaskEventAspectTest.java` — 8 tests

### Files modified
- `backend/task-service/pom.xml` — Added `spring-boot-starter-kafka` dependency
- `backend/task-service/src/main/resources/application.yaml` — Added Kafka producer config (`bootstrap-servers: localhost:9092`, serializers)

### What did NOT change
- No existing task-service endpoints were modified or removed
- No existing DTOs or controllers were changed in a breaking way
- Frontend can continue calling existing task CRUD endpoints unchanged

---

## 7. What Changed in notification-service (already implemented)

The notification-service was implemented prior to this task and includes:
- REST controller at `/api/notifications` (all 5 endpoints above)
- Kafka consumer listening on `notifications` topic
- JPA entity + Flyway migration (`V1__create_notifications_table.sql`)
- Repository + service + mapper layers
- 25 passing tests

---

## 8. Frontend Checklist (what to build next)

1. **`notifications` module** under `src/modules/` with `_types`, `_api`, `_slices`, `_sagas`, `_ui`, `_consts` subdirectories
2. **Toast component** — bottom-right corner, max 5 stacked newest-on-top, 400×80 px rounded corners, colors green/orange/red/blue by event type, theme-aware styling, animated show/hide, X button, per-card 2-second auto-close timer, hover suspends all timers
3. **Bell button** — top-right near Create task button, unread counter capped at "10+", click navigates to `/notifications`, counter updates in real time via WebSocket
4. **`/notifications` page** — paginated list (default 20, options 10/20/50/100/200), Read/Unread filter, multiselect with bulk Read/Unread/Delete, reuse toast notification card component for list items
5. **WebSocket client** — connect via `WS_BASE_URL`, listen for new notifications, update toast stack + bell counter + list in real time
6. **Pagination constants** — shared location consumed by both tasks and notifications modules (default 20; options 10, 20, 50, 100, 200)

---

## 9. Testing Seams (for reference)

- **Backend:** REST controller tests via MockMvc; Kafka consumer tested with embedded broker mock; aspect tested through controller behavior (events emitted on CUD)
- **Frontend:** React component tests via React Testing Library; Redux store/saga tests for notification state logic; API client and WebSocket mocked at component/store boundary

---

*Prepared by backend implementation. Frontend engineer: proceed with module scaffolding and component implementation using the API contracts above.* 
