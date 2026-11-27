# Praful Martis — Personal Website

A responsive personal website built with React, TypeScript, and Vite, with a Java 17 / Spring Boot REST API built by Maven.

## Requirements

- Node.js 20.19+ (or 22.12+)
- Java 17+
- Maven 3.9+

## Run locally

Start the REST API in one terminal:

```powershell
cd backend
mvn spring-boot:run
```

In another terminal, start the React development server from the repository root:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173` or `http://localhost:8080`; the Spring Boot root redirects to the Vite development server. Vite proxies `/api` requests to Spring Boot on port 8080.

The API exposes `GET /api/profile`, `GET /api/health`, and `GET /api/resume`. The résumé PDF in `resources/` is packaged into the Maven application at build time.
Set `website.frontend-url` to the deployed frontend URL when running the API outside local development.

## Production builds

Build the frontend with `npm run build`. Build the Spring Boot application from `backend/` with `mvn clean package`; the executable JAR is created under `backend/target/`.

The frontend is ready to deploy as static assets, with `/api` routed to the Spring Boot service by the eventual hosting layer.
