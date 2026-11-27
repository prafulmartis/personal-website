# Project Progress

## Application

- Personal portfolio and career-focused Digital Twin for Praful Martis.
- Frontend: React, TypeScript, and Vite.
- Backend: Java 17, Spring Boot, REST, and Maven.
- The production frontend is bundled into the Spring Boot application and served from the same origin as its API.
- The Digital Twin calls OpenRouter from the backend using `nvidia/nemotron-3.5-lightning:free`. The OpenRouter key must remain server-side.

## Local Development

- Start the backend from `backend/` with `mvn spring-boot:run`.
- Start the frontend from the repository root with `npm install` and `npm run dev`.
- The frontend development server runs at `http://localhost:5173` and proxies `/api` to the backend at port `8080`.
- Build the frontend with `npm run build`.
- Run backend tests with `mvn -f backend/pom.xml test`.
- Build and run the combined container:

  ```powershell
  docker build -t praful-personal-website:latest .
  docker run --rm -p 8080:8080 --env-file .env praful-personal-website:latest
  ```

- `.env` is local-only, ignored by Git, and excluded from the Docker build. Do not copy secrets into frontend code, container images, documentation, or commits.

## AWS Deployment

- Region: `us-east-1`.
- The image is in ECR repository `praful-personal-website`, tagged `latest`.
- Image digest at deployment: `sha256:27cde0c19783d2242f0d619575aebc900cf8b3a3d1f38eabdb3c254ecc18022a`.
- ECS Express Mode cluster and service: `praful-personal-website`.
- Public endpoint: <https://pr-1c904381cbd24169b52c0d721d8e816a.ecs.us-east-1.on.aws>
- The service runs one Linux/x86 Fargate task (0.25 vCPU, 1 GiB memory), with a public HTTPS load balancer and `/api/health` health check.
- The website, health endpoint, and Digital Twin chat were verified over HTTPS after deployment.
- The OpenRouter key is stored in AWS Secrets Manager as `OPENROUTER_API_KEY`; ECS injects the raw secret into the backend. Never retrieve or print its value unnecessarily.
- CloudWatch logs use `/ecs/praful-personal-website` with seven-day retention.
- IAM Identity Center CLI profile `personal-website` uses the restricted `PersonalWebsiteOperator` permission set. Temporary `AdministratorAccess` was removed after deployment. Do not use root credentials for routine work.
- AWS resources incur ongoing charges while the ECS task and load balancer run. Delete the ECS Express service when it is no longer needed.

## Recent Verification

- Frontend production build passed.
- All 12 backend tests passed.
- The packaged Spring Boot JAR was checked to include the frontend assets and résumé.
- The Docker image was built and smoke-tested locally.
- ECS service rollout completed; public homepage, `/api/health`, and `/api/chat` returned HTTP 200.

## Repository

- Current deployment-preparation commit: `406c869` (`Prepare Digital Twin for container deployment`).
- The `.env` file and its key are not tracked or committed.
