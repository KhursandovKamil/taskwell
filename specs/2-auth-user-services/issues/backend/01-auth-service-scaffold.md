# 01: Auth-service scaffold

**What to build:** A new Spring Boot Maven module `backend/auth-service` following the same structure as `task-service` (POM, application.yaml, Dockerfile, main class). It exposes REST endpoints under `/auth/*` and runs on port 8081.

**Blocked by:** None (can start immediately once spec is approved)

**Status:** ready-for-agent

- [ ] `backend/auth-service/pom.xml` with parent `com.taskwell:backend`, Spring Boot web, data-jpa, validation, oauth2-resource-server, postgresql, lombok, mapstruct
- [ ] `backend/auth-service/src/main/java/com/taskwell/authservice/AuthServiceApplication.java`
- [ ] `backend/auth-service/src/main/resources/application.yaml` (port 8081, datasource to `auth_db`)
- [ ] `backend/auth-service/Dockerfile` (multi-stage, port 8081)
- [ ] Module added to `backend/pom.xml` `<modules>`
- [ ] `db/migration/V1__create_users_table.sql` and `V2__create_refresh_tokens_table.sql` (see spec schema)
- [ ] Service boots and responds to health endpoint
