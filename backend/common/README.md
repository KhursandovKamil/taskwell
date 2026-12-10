# Common Module

Shared library used by `auth-service`, `user-service`, `task-service`, `notification-service`, and `websocket-service`.
Not a runnable Spring Boot app (`spring-boot.run.skip=true`) — it is built as a dependency
by the service profiles that need it.

## Contents

| Package | Description |
|---------|-------------|
| `com.taskwell.common.BaseEntity` | Base JPA entity with `id`, `inserted_on`, `updated_on` |
| `com.taskwell.common.GlobalExceptionHandler` | `@ControllerAdvice` mapping exceptions to HTTP status codes |
| `com.taskwell.common.WhereNotDeleted` | Soft-delete filter annotation |
| `com.taskwell.common.exception.*` | Shared domain exceptions (e.g. `UserNotFoundException`, `InvalidCredentialsException`) |
| `com.taskwell.common.security.*` | JWT verification: `@EnableJwtSecurity`, `SecurityConfig`, `JwtAuthenticationFilter`, `JwtConfig`, `AccountContext` (reads `auth.jwt.public-key-location`) |
| `com.taskwell.common.jobs.*` | Background jobs kept in Redis. A service opts in with `@EnableJobs`, sets `jobs.base-path` and supplies a `JobHandler` bean per job type. A job that breaks reports `failed`; a start that cannot be accepted (queue full or Redis not writable) answers `503`. Finished jobs are kept 10 minutes, unfinished ones 24 hours |
| `com.taskwell.common.dto.TaskDTO` | Full task representation |
| `com.taskwell.common.dto.TaskListDTO` | Task summary for list views |
| `com.taskwell.common.dto.ChecklistItemDTO` | Checklist item belonging to a task |
| `com.taskwell.common.dto.AuthRequestDTO`, `AuthResponseDTO`, `SignupRequestDTO`, `RegisterUserRequestDTO`, `ResetPasswordRequest`, `EmailUsernameRequest` | Auth request/response payloads |
| `com.taskwell.common.dto.UserDTO`, `AccountDTO` | User and account representations |
| `com.taskwell.common.dto.NotificationDTO` | Notification pushed to WebSocket clients |
| `com.taskwell.common.dto.NotificationCreateDTO` | Kafka message for creating a notification |
| `com.taskwell.common.kafka.EmptyAwareJsonDeserializer` | Null-safe Kafka JSON deserializer |

## Database migrations

`src/main/resources/db/migration/` holds Flyway SQL migrations shared across services
(currently a placeholder `.gitkeep`; each service owns its own migration scripts).

## Build

From the backend root:

```bash
mvn -pl common -am clean install
```
