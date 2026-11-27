FROM node:22-bookworm-slim AS frontend-build
WORKDIR /workspace
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tsconfig*.json ./
COPY src ./src
COPY resources ./resources
RUN npm run build

FROM maven:3.9-eclipse-temurin-17 AS backend-build
WORKDIR /workspace
COPY backend ./backend
COPY resources ./resources
COPY --from=frontend-build /workspace/dist/ ./backend/src/main/resources/static/
RUN mvn -B -f backend/pom.xml package

FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
COPY --from=backend-build /workspace/backend/target/personal-website-api-1.0.0.jar ./app.jar
ENV PORT=8080
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
