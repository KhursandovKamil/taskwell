# Multi-stage Dockerfile for the WebSocket Service
FROM eclipse-temurin:27-jdk AS builder
WORKDIR /workspace

RUN apt-get update && apt-get install -y --no-install-recommends maven && rm -rf /var/lib/apt/lists/*

COPY pom.xml pom.xml
COPY common common
COPY websocket-service websocket-service
RUN mvn -q -pl websocket-service -am clean package -DskipTests

FROM eclipse-temurin:27-jre
WORKDIR /app
COPY --from=builder /workspace/websocket-service/target/*.jar app.jar
EXPOSE 8083
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
