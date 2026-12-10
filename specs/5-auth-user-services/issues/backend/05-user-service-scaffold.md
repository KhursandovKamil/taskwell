# 05: User-service scaffold

**What to build:** A new Spring Boot Maven module `backend/user-service`, port 8082, exposing REST endpoints under `/users/*` and `/tasks/*`.

**Blocked by:** 01-auth-service-scaffold

**Status:** Implemented

- [x] `backend/user-service/pom.xml` with Spring Boot web, data-jpa, validation, oauth2-resource-server, postgresql, lombok, mapstruct
- [x] `backend/user-service/src/main/java/com/taskwell/userservice/UserServiceApplication.java`
- [x] `backend/user-service/src/main/resources/application.yaml` (port 8082, datasource)
- [x] `backend/user-service/Dockerfile` (port 8082)
- [x] Module added to `backend/pom.xml` `<modules>`
- [x] Service boots and responds to health endpoint
