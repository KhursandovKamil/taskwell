# 01: Auth-service scaffold

**What to build:** A new Spring Boot Maven module `backend/auth-service` following the same structure as `task-service` (POM, application.yaml, Dockerfile, main class). It exposes REST endpoints under `/auth/*` and runs on port 8081.

**Blocked by:** None (can start immediately once spec is approved)

**Status:** Implemented

- [x] `backend/auth-service/pom.xml` with parent `com.taskwell:backend`, Spring Boot web, data-jpa, validation, oauth2-resource-server, postgresql, lombok, mapstruct
- [x] `backend/auth-service/src/main/java/com/taskwell/authservice/AuthServiceApplication.java`
- [x] `backend/auth-service/src/main/resources/application.yaml` (port 8081, datasource to `auth_db`)
- [x] `backend/auth-service/Dockerfile` (multi-stage, port 8081)
- [x] Module added to `backend/pom.xml` `<modules>`
- [x] `db/migration/V1__create_users_table.sql` and `V2__create_refresh_tokens_table.sql` (see spec schema)
- [x] Service boots and responds to health endpoint
