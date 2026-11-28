# 01: Backend scaffold & data foundation

**What to build:** A runnable, containerised backend platform under the `backend/` root: `backend/pom.xml` (super POM aggregating `common`, `apigateway`, `task-service`), `backend/common/`, `backend/apigateway/` (Spring Cloud Gateway, CORS locked to `localhost:3000`), `backend/task-service/`, `backend/docker-compose.yml` (PostgreSQL per service, gateway on 8080, task-service on 8081, shared network), plus Flyway migration directories per service. Shared DTO location decision (`common/` vs task-service) is left open per the spec's open flag.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `backend/common/` module compiles with BaseEntity and GlobalExceptionHandler
- [ ] `backend/apigateway/` module compiles; routes `/api/tasks` to task-service on port 8081
- [ ] CORS configured at gateway level only, allowing `localhost:3000`
- [ ] `backend/task-service/` module compiles, listening on port 8081
- [ ] Dockerfile per service (multi-stage Java build, port exposure), located beside each module under `backend/`
- [ ] `backend/docker-compose.yml` spins up gateway, task-service, and PostgreSQL per service on a shared network
- [ ] Flyway versioned migration directories exist for each service under `backend/*/src/main/resources/db/migration/` (ready for ticket 03/04 schemas)
- [ ] `mvn -P` profile or equivalent builds all modules from `backend/` root
