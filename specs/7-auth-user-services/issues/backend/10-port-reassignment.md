# 10: Port reassignment — existing services to new ports

**What to build:** Move task-service from port 8081 to 8083 and notification-service from port 8082 to 8084, freeing 8081 and 8082 for auth-service and user-service per the spec's port allocation table. Update each service's `application.yaml` and the `docker-compose.yml` port mappings.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] task-service `application.yaml` server.port = 8083
- [ ] notification-service `application.yaml` server.port = 8084
- [ ] docker-compose.yml: task-service port mapping 8083:8083, notification-service 8084:8084
- [ ] Both services boot and respond to health endpoint on new ports
