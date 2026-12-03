# WebSocket Service

Lightweight Spring Boot service on port 8083 with no database dependency.
Consumes `NotificationEvent` messages from the Kafka topic `notifications`
and pushes them to connected WebSocket clients (consumer logic added in ticket 04).

## Build & run

```bash
# From the backend root
mvn -pl websocket-service -am clean install
mvn -pl websocket-service spring-boot:run
```

The app starts on **port 8083**. No datasource, no JPA, no database.

## Configuration

`src/main/resources/application.yaml`:

- Spring application name: `websocket-service`
- Server port: `8083`

## Docker

Built and run via `docker-compose.yml` (backend root): service `websocket-service` on `8083`.
