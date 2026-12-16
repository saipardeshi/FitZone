# FitZone in one container: the Spring Boot API also serves the built React app.
# Works on any host that runs Docker images (Render, Railway, Koyeb, Fly.io, a VPS...).
#
# Required at run time:
#   MONGODB_URI        e.g. mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/fitzone
#   FITZONE_PASSWORD   8+ characters; the app refuses to start without it, because this image accepts
#                      requests from any address
# Optional: ANTHROPIC_API_KEY (AI features), FITZONE_ZONE (default Asia/Kolkata), PORT (default 8080)

# ---- 1. Build the frontend -------------------------------------------------------------------------
FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- 2. Build the backend with the frontend inside -------------------------------------------------
FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /api
COPY backend/pom.xml ./
# Download dependencies in their own layer, so code changes rebuild faster
RUN mvn -B -q dependency:go-offline || true
COPY backend/src ./src
COPY --from=web /web/dist ./src/main/resources/static
RUN mvn -B -q -DskipTests package && cp target/fitzone-backend-*.jar /api/app.jar

# ---- 3. Run ----------------------------------------------------------------------------------------
FROM eclipse-temurin:21-jre
RUN useradd --system --uid 10001 --no-create-home fitzone
WORKDIR /app
COPY --from=api /api/app.jar app.jar
USER fitzone

# Listen on all interfaces, accept any host name (the password protects the API), trust the platform's
# proxy for visitor addresses, and fit in a small (512 MB) instance.
ENV FITZONE_BIND_ADDRESS=0.0.0.0 \
    FITZONE_ALLOWED_HOSTS=* \
    FITZONE_FORWARD_HEADERS=native \
    SERVER_TOMCAT_THREADS_MAX=50 \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k"

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
