# 01: Backend - Kafka infrastructure & notification-service scaffold

**What to build:** Add Kafka broker to Docker Compose (none exists today). Scaffold a new `notification-service` Spring Boot application (Java 27, Spring Boot 4.1.2+, Maven) that owns `notifications_db`, exposes a REST API for notifications, pushes to the frontend via WebSocket through the API gateway, and consumes the Kafka `notifications` topic. Add Flyway migration directory for the notifications schema. One PostgreSQL database owned by `notification-service`.

**Blocked by:** None (can start immediately once spec is approved)

**Status:** ready-for-agent

- [ ] Kafka broker added to `docker-compose.yml` (root or backend compose)
- [ ] `notification-service` module compiles, listening on its own port (8082+)
- [ ] `notification-service` depends on Kafka and PostgreSQL in compose
- [ ] Flyway migration directory exists for `notification-service`
- [ ] `notification-service` Dockerfile (multi-stage Java build, port exposure)
- [ ] `mvn` build from `backend/` root includes `notification-service`
