# 05: User-service scaffold

**What to build:** A new Spring Boot Maven module `backend/user-service`, port 8082, exposing REST endpoints under `/users/*` and `/tasks/*`.

**Blocked by:** 01-auth-service-scaffold

**Status:** ready-for-agent

- [ ] `backend/user-service/pom.xml` with Spring Boot web, data-jpa, validation, oauth2-resource-server, postgresql, lombok, mapstruct
- [ ] `backend/user-service/src/main/java/com/taskwell/userservice/UserServiceApplication.java`
- [ ] `backend/user-service/src/main/resources/application.yaml` (port 8082, datasource)
- [ ] `backend/user-service/Dockerfile` (port 8082)
- [ ] Module added to `backend/pom.xml` `<modules>`
- [ ] Service boots and responds to health endpoint
