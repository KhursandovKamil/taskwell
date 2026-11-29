# Multi-stage Dockerfile for the API Gateway service
FROM eclipse-temurin:27-jdk AS builder
WORKDIR /workspace

# Dependency resolution first (better layer caching)
COPY pom.xml pom.xml
COPY common common
COPY apigateway apigateway
RUN mvn -q -pl apigateway -am clean package -DskipTests

FROM eclipse-temurin:27-jre
WORKDIR /app
COPY --from=builder /workspace/apigateway/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
