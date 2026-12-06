# 11: Apigateway routes for auth-service and user-service

**What to build:** Add gateway routes so the frontend can reach auth and user services through apigateway: `/api/auth/**` → auth-service:8081, `/api/users/**` → user-service:8082. Update existing task/notification routes to point at the new ports (8083, 8084).

**Blocked by:** 01-auth-service-scaffold, 05-user-service-scaffold, 10-port-reassignment

**Status:** ready-for-agent

- [ ] Route `/api/auth/**` → `http://localhost:8081`
- [ ] Route `/api/users/**` → `http://localhost:8082`
- [ ] Route `/api/tasks/**` → `http://localhost:8083` (was 8081)
- [ ] Route `/api/notifications/**` → `http://localhost:8084` (was 8082)
- [ ] CORS allows credentials for cookie-based refresh token transport
