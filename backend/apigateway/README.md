# API Gateway

Spring Cloud Gateway (WebFlux). Single entry point for the frontend: routes requests to every backend service and proxies the notification WebSocket. Runs on **port 8080**.

## Build & run

```bash
# From the backend root
mvn -P apigateway
```

## Configuration

`src/main/resources/application.yaml`:

- Server port: `8080`
- Routes (paths are forwarded unchanged unless noted):

| Path | Target | Port |
|------|--------|------|
| `/auth/**` | auth-service | `8081` |
| `/api/users/**` | user-service | `8082` |
| `/api/tasks/**` | task-service | `8083` |
| `/api/notifications/**` | notification-service | `8084` |
| `/api/notifications/ws` | websocket-service (rewritten to `/notifications`) | `8085` (`WEBSOCKET_SERVICE_URI`) |

- Route targets default to `localhost` and are overridable with `AUTH_SERVICE_URI`, `USER_SERVICE_URI`, `TASK_SERVICE_URI`, `NOTIFICATION_SERVICE_URI`, `WEBSOCKET_SERVICE_URI` (set in `docker-compose.yml` to the container hostnames)
- CORS and WebSocket allowed origin: `FRONTEND_ORIGIN` (default `http://localhost:3000`); methods `GET, POST, PUT, DELETE, PATCH, OPTIONS`; credentials allowed

## Verify

```bash
curl -i http://localhost:8080/api/tasks   # 401 without a JWT; proxied to task-service
```

The target services must be running for their routes to work.

## Docker

Built and run via `docker-compose.yml` (backend root): service `apigateway` on `8080`, depending on all other services.
