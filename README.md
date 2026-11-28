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

Open `http://localhost:5173` during development; Vite proxies `/api` requests to Spring Boot on port 8080. When the production frontend is bundled into Spring Boot, the backend serves the website from `http://localhost:8080`.

The API exposes `GET /api/profile`, `GET /api/health`, and `GET /api/resume`. The résumé PDF in `resources/` is packaged into the Maven application at build time.
Set `website.frontend-url` to the deployed frontend URL when running the API outside local development.

The Digital Twin chat uses OpenRouter's `nvidia/nemotron-3.5-lightning:free` model through `POST /api/chat`. The backend reads the OpenRouter API key from the root `.env` (`OPENROUTER_API_KEY`; `OPEN_ROUTER_API_KEY` is also accepted). Keep `.env` private and never expose the key in frontend code. Chat messages are sent to OpenRouter for replies; visitors are reminded not to share sensitive information. The API accepts up to 12 messages per request, with a 2,000-character limit per message. Override the model using `OPENROUTER_MODEL` if needed.

## Package and deploy

The root `Dockerfile` builds the React frontend, packages it into Spring Boot, and creates a single runnable container. The application serves the website and `/api` endpoints from the same origin.

Build and run it locally with Docker:

```powershell
docker build -t praful-personal-website .
docker run --rm -p 8080:8080 --env-file .env praful-personal-website
```

Open `http://localhost:8080`. In AWS, deploy the container image and configure `OPENROUTER_API_KEY` as a secret in the hosting service; never bake `.env` or the key into the image. Configure the service to listen on port `8080` and use `/api/health` for its health check.

**AWS availability note:** AWS [no longer accepts new App Runner customers](https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html). If your account already has access, it can run this container from an image in Amazon ECR. Otherwise, AWS recommends ECS Express Mode, which also runs container images. Both use the same Docker image built here.

For the detailed development, packaging, AWS setup, deployment, troubleshooting, and operations walkthrough, see [Development to AWS Deployment](DEVELOPMENT-TO-DEPLOYMENT.md).
