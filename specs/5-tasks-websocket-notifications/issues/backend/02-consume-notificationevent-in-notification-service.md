# 02: Consume NotificationEvent in notification-service (consumer config unchanged)

**What to build:** notification-service consumes NotificationEvent from the notifications topic under consumer group notification-service with auto-offset-reset: earliest — unchanged from before. The consumer-side mirror record is renamed, NotificationKafkaConsumer is updated so no intermediate mapping is needed, and application.yaml deserialization type plus consumer tests are updated. No schema changes, no consumer config changes.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Rename the consumer-side mirror event record TaskNotificationEvent → NotificationEvent
- [ ] Update NotificationKafkaConsumer to consume NotificationEvent directly and persist each event as a Notification row
- [ ] Update application.yaml deserialization default type to NotificationEvent
- [ ] Update consumer tests so a consumed event persists a Notification row
- [ ] Verify consumer group-id and auto-offset-reset are unchanged (earliest)
