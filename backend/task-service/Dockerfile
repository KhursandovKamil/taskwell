# Multi-stage Dockerfile for the Task Service
FROM eclipse-temurin:27-jdk AS builder
WORKDIR /workspace

# Dependency resolution first (better layer caching)
COPY pom.xml pom.xml
COPY common common
COPY task-service task-service
RUN mvn -q -pl task-service -am clean package -DskipTests

FROM eclipse-temurin:27-jre
WORKDIR /app
COPY --from=builder /workspace/task-service/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
