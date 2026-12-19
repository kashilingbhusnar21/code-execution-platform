# ==========================================
# Stage 1: Build JAR with Maven + JDK 17
# ==========================================
FROM maven:3.9.9-eclipse-temurin-17-alpine AS builder
WORKDIR /build

# Copy pom.xml first to cache Maven dependencies
COPY pom.xml .
RUN mvn -B dependency:go-offline

# Copy source code and package the application
COPY src ./src
RUN mvn -B package -DskipTests

# ==========================================
# Stage 2: Slim JRE 17 Runtime (Non-root)
# ==========================================
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Create non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Copy only the executable JAR from the builder stage
COPY --from=builder /build/target/*.jar app.jar
RUN chown appuser:appgroup app.jar

USER appuser
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
