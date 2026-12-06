# 12: Docker-compose — add auth-service and user-service

**What to build:** Add auth-service and user-service containers to `docker-compose.yml` with their assigned ports (8081, 8082), databases, and dependencies. All five backend services are orchestrated together.

**Blocked by:** 01-auth-service-scaffold, 05-user-service-scaffold, 10-port-reassignment

**Status:** ready-for-agent

- [ ] auth-service container: port 8081, `auth_db` database
- [ ] user-service container: port 8082, database (shared or separate per open question #1)
- [ ] Existing services reference new ports (8083, 8084)
- [ ] `docker-compose up` brings all services up and they respond to health endpoints
