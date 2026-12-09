# WebSocket Service

Lightweight Spring Boot service on **port 8085** with no database dependency. Consumes `NotificationDTO` messages from the Kafka topic `notifications` (published by notification-service) and pushes them to connected WebSocket clients. Verifies JWTs with the shared public key.

## Build & run

```bash
# From the backend root
mvn -P websocket-service
```

The profile builds `common` + `websocket-service`. Requires Kafka at `localhost:9092` and the JWT public key (`./backend/tools/generate-keys.sh`). No datasource, no JPA, no database.

## Configuration

`src/main/resources/application.yaml`:

- Server port: `8085`
- Kafka consumer: `localhost:9092`, group `websocket-service`, topic `notifications`, `auto-offset-reset: latest` (no replay, ADR 0006)
- JWT public key: `classpath:keys/jwt-public.pem`
- Allowed WebSocket origin: `FRONTEND_ORIGIN` (default `http://localhost:3000`)

## WebSocket endpoint

The handler is registered at `/notifications` on this service. Through the gateway the browser connects to `ws://localhost:8080/api/notifications/ws?access_token=<jwt>` (the gateway rewrites the path). Browsers cannot set an `Authorization` header on a WebSocket, so the token is passed as the `access_token` query parameter.

## Docker

Built and run via `docker-compose.yml` (backend root): service `websocket-service` on `8085`.
