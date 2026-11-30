# 03: Backend - task-service Kafka event publishing aspect

**What to build:** Add `spring-kafka` dependency to `task-service`. Implement a controller-unaware AOP aspect (modeled on the existing `AuditLoggingAspect`) that intercepts `create`/`update`/`delete` task controller methods and emits `task.created`/`task.updated`/`task.deleted` events to the Kafka `notifications` topic. Aspect is transparent to controllers; no per-endpoint code.

**Blocked by:** 01 (Kafka broker present)

**Status:** ready-for-agent

- [ ] `spring-kafka` dependency added to `task-service`
- [ ] Kafka producer config (KafkaTemplate) in `task-service`
- [ ] AOP aspect emits task CUD events to Kafka `notifications` topic
- [ ] Aspect is controller-unaware (no per-endpoint instrumentation)
- [ ] Controller tests verify events are emitted on create/update/delete
