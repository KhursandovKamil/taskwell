# 01: Job-queue infrastructure (Redis + Kafka topic)

**What to build:** Taskwell gets a per-service Redis instance for the tasks service, used to hold short-lived job state and CSV artifacts, plus a service-scoped Kafka topic for export jobs. Export endpoints can now be backed by Redis keyed by job id with a 60s TTL, and dispatch goes to `task-export-jobs`. Nothing task-specific is built here — just the shared plumbing future heavy operations (CSV upload, users export) can reuse.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] docker-compose.yml gains a `redis-taskwell-tasks` service (`redis:7-alpine` on port 6379); task-service depends on it and sets `SPRING_DATA_REDIS_HOST/PORT`
- [ ] task-service POM gains `spring-boot-starter-data-redis`
- [ ] `application.yaml` sets `spring.data.redis.host=localhost`, `spring.data.redis.port=6379`; Kafka config includes consumer deserializers and trusted packages for `com.taskwell.task.queue`
- [ ] Kafka topic `task-export-jobs` exists for export jobs; notification-service Kafka usage unchanged
- [ ] task-service boots and connects to Redis
