# 01: Backend scaffold & data foundation

**What to build:** A runnable, containerised backend platform: the common module, the API gateway (Spring Cloud Gateway, CORS locked to `localhost:3000`), the task-service module, Dockerfiles, and Docker Compose wiring PostgreSQL per service, gateway on 8080 and task-service on 8081 on a shared network, plus Flyway migration directories per service. Shared DTO location decision (`common/` vs task-service) is left open per the spec's open flag.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] common module compiles with BaseEntity and GlobalExceptionHandler
- [ ] apigateway module compiles; routes `/api/tasks` to task-service on port 8081
- [ ] CORS configured at gateway level only, allowing `localhost:3000`
- [ ] task-service module compiles, listening on port 8081
- [ ] Dockerfile per service (multi-stage Java build, port exposure)
- [ ] docker-compose spins up gateway, task-service, and PostgreSQL per service on a shared network
- [ ] Flyway versioned migration directories exist for each service (ready for ticket 03/04 schemas)
- [ ] `mvn -P` profile or equivalent builds all modules from root
