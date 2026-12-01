# API Gateway

Spring Cloud Gateway. Routes `/api/tasks/**` → task-service on port 8081. Runs on **port 8080**.

## Build & run

```bash
# From the backend root
mvn -P apigateway
```

## Configuration

`src/main/resources/application.yaml`:

- Server port: `8080`
- Route: `/api/tasks/**` → `http://localhost:8081` (task-service)
- CORS: allows `http://localhost:3000` for `GET, POST, PUT, DELETE, OPTIONS`

## Verify

```bash
curl http://localhost:8080/api/tasks   # proxied to task-service
```

task-service must be running on port 8081 for the route to work.

## Docker

Built and run via `docker-compose.yml` (backend root): service `apigateway` on `8080`, depending on `task-service`.