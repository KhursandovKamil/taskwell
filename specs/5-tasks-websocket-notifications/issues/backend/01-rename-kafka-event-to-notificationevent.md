# 01: Rename Kafka event TaskNotificationEvent → NotificationEvent (task-service producer)

**What to build:** task-service publishes task.created / task.updated / task.deleted as NotificationEvent on the notifications topic via the existing controller-unaware AOP aspect. The aspect logic stays unchanged; only the event record and its references in the producer and aspect are renamed, plus the aspect test is updated. No change to when or how events are published.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Rename the producer-side Kafka event record TaskNotificationEvent → NotificationEvent, keeping the same fields (entityType, entityId, title, message, url)
- [ ] Update TaskEventProducer to send NotificationEvent on task CUD
- [ ] Update TaskEventAspect to build and publish NotificationEvent
- [ ] Update TaskEventAspectTest so task CUD still publishes NotificationEvent to the topic with the Kafka producer mocked
- [ ] Verify no other task-service code references TaskNotificationEvent
