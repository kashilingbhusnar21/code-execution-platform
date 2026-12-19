# Stage 1: Build JAR
FROM maven:3.9.9-eclipse-temurin-17-alpine AS builder
WORKDIR /build

COPY pom.xml .
RUN mvn -B dependency:go-offline

COPY src ./src
RUN mvn -B package -DskipTests

# Stage 2: Slim JRE 17 + Docker CLI
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Install only the docker client so ProcessBuilder can talk to host docker.sock
RUN apk add --no-cache docker-cli

COPY --from=builder /build/target/*.jar app.jar

ENTRYPOINT ["java", "-jar", "app.jar"]