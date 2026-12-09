FROM eclipse-temurin:27-jdk AS builder
WORKDIR /workspace

RUN apt-get update && apt-get install -y --no-install-recommends maven && rm -rf /var/lib/apt/lists/*

COPY pom.xml pom.xml
COPY common common
COPY auth-service auth-service
COPY apigateway apigateway
RUN mvn -q -Pauth-service -pl auth-service -am clean package -DskipTests

FROM eclipse-temurin:27-jre
WORKDIR /app
COPY --from=builder /workspace/auth-service/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
