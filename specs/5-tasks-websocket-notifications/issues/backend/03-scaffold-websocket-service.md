# 03: Scaffold websocket-service module (port 8083, no database)

**What to build:** New Spring Boot module websocket-service on port 8083 with no datasource or JPA dependency. It contains a NotificationEvent record for Kafka deserialization, a Dockerfile, is registered in the parent Maven pom.xml, and is added as a service in backend/docker-compose.yml. Verified: the module builds and starts; it has no database dependency.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Create backend/websocket-service as a new Spring Boot module on port 8083 with no datasource/JPA
- [ ] Add a NotificationEvent record for deserializing Kafka messages from the notifications topic
- [ ] Add a Dockerfile (multi-stage Java build, port 8083 exposed)
- [ ] Register websocket-service in the parent pom.xml modules
- [ ] Add websocket-service service to backend/docker-compose.yml
- [ ] Verify the module builds and starts with no database dependency
