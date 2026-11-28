# Development to AWS Deployment Guide

This guide records how the Praful Martis portfolio and Digital Twin were developed, packaged, and deployed. It explains the purpose of each stage and gives safe command examples for repeating common operations.

> **Secrets and sign-in safety:** Examples use placeholders for AWS account IDs and secret values. Never commit `.env`, put an API key in a Docker image or frontend bundle, or paste AWS passwords, MFA codes, authorization codes, or access keys into a document or chat. Temporary SSO browser URLs and one-time device codes from the setup session are intentionally omitted.

## 1. Product and design goals

The original request was to build a polished professional portfolio that could run locally first and later be deployed to AWS. It needed to present Praful's background, career journey, future portfolio links, and résumé, using React/TypeScript for the frontend and Java/Spring Boot/REST with Maven for the backend.

The site was refined over a series of requests:

- Established an enterprise-meets-edgy visual direction, then iterated on typography and a cool deep-blue theme.
- Added the About section and résumé-based career timeline.
- Added GitHub project links, LinkedIn, and email contact.
- Added and repeatedly adjusted the supplied portrait so it was well positioned and showed more of the hair.
- Refined the title, name/wordmark, About copy, and project list to match the requested wording.
- Added a floating “Digital Twin” chat experience for career questions.

The production frontend and API are served from one Spring Boot application and one origin. This keeps the browser's API requests relative (`/api/...`) and avoids needing separate frontend/API hosting or cross-origin configuration.

## 2. Application architecture

```text
Browser
  ├── GET / and static assets ───────────────> Spring Boot application
  └── /api/profile, /api/health, /api/resume,
      POST /api/chat ─────────────────────────> Spring Boot REST API
                                                   └── HTTPS ──> OpenRouter
```

- **Frontend:** React 18, TypeScript, Vite, and `lucide-react`.
- **Backend:** Java 17, Spring Boot 3.4.1, Maven, and REST endpoints.
- **Digital Twin:** The backend calls OpenRouter using `nvidia/nemotron-3.5-lightning:free`. The model and prompt are server-side; the API key is never sent to the browser.
- **Container:** A multi-stage Docker build creates the frontend, packages the frontend and résumé into the Spring Boot JAR, then runs the JAR on port `8080`.
- **AWS:** An ECR image runs as one Linux/x86 Fargate task in ECS Express Mode, behind a public HTTPS load balancer.

### Main API routes

| Route | Purpose |
|---|---|
| `GET /` | Serves the bundled website in production; redirects to the Vite development server if no bundled `index.html` is present. |
| `GET /api/profile` | Returns profile, focus areas, and career history. |
| `GET /api/health` | Returns `{"status":"UP"}`; also used by the AWS load balancer health check. |
| `GET /api/resume` | Serves the résumé PDF packaged in the application. |
| `POST /api/chat` | Validates the conversation and obtains a career-grounded answer from OpenRouter. |

The chat accepts up to 12 messages per request, each no longer than 2,000 characters, and requires the last message to be from the user. The server prepends a fixed, career-focused system prompt. It caps the total output at 512 tokens and the model's reasoning at 64 tokens; these limits prevent the reasoning model from consuming the entire response budget without producing visible text.

## 3. Local development

### Prerequisites

- Node.js 20.19+ (or 22.12+) and npm.
- Java 17+ and Maven 3.9+.
- Docker Desktop for building/running the container.
- AWS CLI v2 only for AWS operations.

### Configure the OpenRouter key locally

Create a root-level `.env` file with this shape:

```dotenv
OPENROUTER_API_KEY=<your OpenRouter key>
```

The placeholder above is not a real key. Spring Boot imports the root `.env` for local runs, and the backend also accepts the legacy name `OPEN_ROUTER_API_KEY`. The correct name is `OPENROUTER_API_KEY`.

The repository ignores `.env`, and `.dockerignore` excludes it from every Docker build. Keep the actual key private.

### Run the frontend and backend

From the repository root, install frontend dependencies and run Vite:

```powershell
npm install
npm run dev
```

Run the backend in a second terminal:

```powershell
Set-Location backend
mvn spring-boot:run
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:8080`. The backend can also be opened directly on port 8080.

### Build and test before packaging

```powershell
npm run build
mvn -f backend/pom.xml test
```

The frontend build runs TypeScript checks and produces optimized static assets in `dist/`. The Maven test command compiles the Java 17 backend and runs its controller and service tests. The final deployed version passed the frontend production build and all 12 backend tests.

## 4. Package the complete app as a Docker image

The root `Dockerfile` has three stages:

1. A Node 22 stage runs `npm ci` and `npm run build`.
2. A Maven/Temurin 17 stage copies the frontend build into Spring Boot's `static/` resources and packages the executable JAR.
3. A Java 17 JRE stage contains only the runnable JAR. It listens on the `PORT` environment variable, defaulting to `8080`.

`.dockerignore` excludes Git metadata, IDE files, local `.env`, `node_modules`, prior build output, and logs. This keeps local secrets and unnecessary files out of the image build context.

Build and run locally:

```powershell
docker build -t praful-personal-website:latest .
docker run --rm -p 8080:8080 --env-file .env praful-personal-website:latest
```

`-p 8080:8080` maps host port 8080 to container port 8080; `--env-file .env` passes the local key into the backend at runtime. It does **not** copy `.env` into the image. Browse to `http://localhost:8080`.

The image was built on Docker Desktop as a Linux/amd64 image, approximately 416 MB. It was smoke-tested by checking that the root page and `/api/health` both responded successfully.

### Port mapping gotcha

One initial container was started without `-p`, so Docker showed only `8080/tcp` and `http://localhost:8080` refused the connection. A port being exposed inside an image is not the same as publishing it to the host. The working local command is:

```powershell
docker run --detach --publish 8080:8080 --env-file .env `
  --name praful-personal-website-local praful-personal-website:latest
```

Check or stop that named container with:

```powershell
docker ps
docker stop praful-personal-website-local
```

Use the name only if that container exists. The local app processes and container were later checked and stopped; this has no effect on the AWS-hosted service.

## 5. Publish the image to Amazon ECR

Amazon Elastic Container Registry (ECR) stores the Docker image privately so ECS can pull it. The repository used is `praful-personal-website` in `us-east-1`, with tag `latest`. AWS closed App Runner to new customers and recommends ECS Express Mode for new container services; see the [App Runner availability notice](https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html).

The image was pushed to ECR before the AWS service was created. To repeat the push for a later image, substitute your AWS account ID in the registry URI:

```powershell
$AccountId = "<AWS_ACCOUNT_ID>"
$Region = "us-east-1"
$Registry = "$AccountId.dkr.ecr.$Region.amazonaws.com"
$Repository = "$Registry/praful-personal-website"

aws ecr get-login-password --profile personal-website --region $Region |
  docker login --username AWS --password-stdin $Registry

docker tag praful-personal-website:latest "${Repository}:latest"
docker push "${Repository}:latest"
```

Purpose of each operation:

1. `get-login-password` obtains a short-lived Docker login token using the selected AWS profile.
2. `docker login` authenticates Docker to the private ECR registry.
3. `docker tag` gives the local image the ECR repository name and tag.
4. `docker push` uploads the image layers and manifest.

The pushed image was verified in the ECR Images list. Its deployment digest was `sha256:27cde0c19783d2242f0d619575aebc900cf8b3a3d1f38eabdb3c254ecc18022a`. A digest identifies immutable image content; a tag such as `latest` can point to newer content after another push.

## 6. Prepare safe AWS access with IAM Identity Center

AWS App Runner was first considered as the simplest hosting option. AWS documentation said App Runner was closed to new customers, so the deployment plan changed to **Amazon ECS Express Mode**, AWS's recommended managed path for new container services.

The AWS CLI was present at `C:\Program Files\Amazon\AWSCLIV2\aws.exe`. The default CLI identity was the root user, so it was not used to create the service. IAM Identity Center was enabled, a named user was assigned to the account, and a temporary `AdministratorAccess` permission set was used for initial setup.

The access portal URL supplied for sign-in was:

```text
https://d-9066664660.awsapps.com/start
```

The portal URL is not a password. Do not copy one-time authorization URLs or device codes into documentation.

### Configure a named AWS CLI SSO profile

The CLI profile used by the final setup is `personal-website`, in `us-east-1`. The interactive setup can be repeated with:

```powershell
aws configure sso --profile personal-website
aws sso login --profile personal-website
aws sts get-caller-identity --profile personal-website
```

During `aws configure sso`, choose the access portal above, region `us-east-1`, the target AWS account, and the `PersonalWebsiteOperator` permission set. `get-caller-identity` confirms which account and role the profile actually assumed. Do not rely on an unqualified `aws` command when a specific profile is intended.

### Reduce permissions after initial setup

After deployment, the temporary account-wide `AdministratorAccess` assignment was removed. A four-hour `PersonalWebsiteOperator` permission set was created and assigned to the named Identity Center user. It allows scoped management of this site's ECS service, ECR image, logs, and named secret, plus inspection of related service resources. It is not intended as general account administration.

The final role was re-authenticated and used to inspect the ECS service and ECR image. Routine AWS work should use:

```powershell
aws sts get-caller-identity --profile personal-website
```

Never use root credentials for routine deployments. If a future operation is denied, identify the specific missing permission and grant only that permission rather than restoring broad access by default.

## 7. Store the API key in AWS Secrets Manager

The key belongs in AWS Secrets Manager, not in React, Git, Docker build arguments, image layers, or a checked-in task definition. The secret is named `OPENROUTER_API_KEY` in `us-east-1`; ECS injects it into the backend process as the environment variable `OPENROUTER_API_KEY`.

The execution role has `secretsmanager:GetSecretValue` scoped to this one secret. A secret value is never needed for normal deployment diagnostics; inspect only secret metadata and access errors.

### Secret-format incident and fix

The existing AWS secret was initially a JSON object whose `OPENROUTER_API_KEY` field contained the correct local key. ECS was configured with the secret ARN alone, which injected the complete JSON object as the environment variable. OpenRouter rejected that value with HTTP 401.

After confirming the JSON field matched the local `.env` value without displaying either value, permission was explicitly granted to replace the secret with the same key as a raw string. The service task was restarted to read the new secret version. The final public chat test then returned HTTP 200.

This is a useful diagnostic distinction:

- HTTP 401 from OpenRouter can indicate an invalid/malformed token reaching the provider.
- A key may be correct while the **secret's serialization format** is wrong.
- Never print a key to debug it. Compare values in memory or replace the secret securely after confirming the source.

The actual key is intentionally not recorded here.

For a future secret rotation, update the existing secret through the AWS console's protected secret-value editor, then force ECS to start a new task so it reads the latest version:

```powershell
aws ecs update-service --profile personal-website --region us-east-1 `
  --cluster praful-personal-website `
  --service praful-personal-website `
  --force-new-deployment
```

## 8. Create the ECS Express Mode infrastructure

The service lives in `us-east-1`:

- ECS cluster: `praful-personal-website`
- ECS Express service: `praful-personal-website`
- ECR image: `praful-personal-website:latest`
- Container port: `8080`
- Health check: `/api/health`
- Linux/x86 Fargate task: `0.25` vCPU and `1` GiB memory
- Minimum and maximum task count: `1` (fixed at one task for this initial deployment)
- Public HTTPS endpoint managed by ECS Express Mode
- CloudWatch log group: `/ecs/praful-personal-website`, with seven-day retention

ECS Express Mode provisions and manages the service's load balancer, target group, security groups, certificate, and autoscaling configuration. The service was placed in public subnets in the default VPC and assigned a public address through its load balancer.

Two IAM roles were created:

1. **Infrastructure role:** trusted by ECS and attached to AWS's managed ECS Express Gateway infrastructure policy. It lets ECS create and manage the load balancer and related service infrastructure.
2. **Task execution role:** trusted by ECS tasks and attached to `AmazonECSTaskExecutionRolePolicy` so the ECS agent can pull ECR images and write logs. A narrowly scoped inline permission allows it to retrieve the single OpenRouter secret.

The role setup used local, temporary JSON files for the trust and inline policies. The relevant AWS CLI operations were:

```powershell
aws iam create-role --profile personal-website `
  --role-name ECSExpressGatewayInfrastructureRole-PrafulWebsite `
  --assume-role-policy-document file://infra-trust.json

aws iam attach-role-policy --profile personal-website `
  --role-name ECSExpressGatewayInfrastructureRole-PrafulWebsite `
  --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSInfrastructureRoleforExpressGatewayServices

aws iam create-role --profile personal-website `
  --role-name ECSTaskExecutionRole-PrafulWebsite `
  --assume-role-policy-document file://task-trust.json

aws iam attach-role-policy --profile personal-website `
  --role-name ECSTaskExecutionRole-PrafulWebsite `
  --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy

aws iam put-role-policy --profile personal-website `
  --role-name ECSTaskExecutionRole-PrafulWebsite `
  --policy-name ReadOpenRouterSecret `
  --policy-document file://secret-read-policy.json
```

The trust files allow only the relevant AWS service principal to assume each role. The inline task policy grants `secretsmanager:GetSecretValue` only for the OpenRouter secret ARN. Temporary policy JSON files were written outside the repository and removed after role setup.

The ECS cluster and seven-day log group were created before the service. The service create request supplied the ECR image, port, log group, execution/infrastructure roles, secret reference, health check, subnets, 256 CPU units, 1024 MiB memory, x86 architecture, and min/max task count of one.

### Representative CLI operations used

The real setup used the AWS CLI under the named SSO profile. Account-specific ARNs and secret contents are deliberately replaced with placeholders here:

```powershell
aws ecr describe-repositories `
  --profile personal-website --region us-east-1 `
  --repository-names praful-personal-website

aws ecr describe-images `
  --profile personal-website --region us-east-1 `
  --repository-name praful-personal-website

aws ecs create-cluster `
  --profile personal-website --region us-east-1 `
  --cluster-name praful-personal-website

aws logs create-log-group `
  --profile personal-website --region us-east-1 `
  --log-group-name /ecs/praful-personal-website

aws logs put-retention-policy `
  --profile personal-website --region us-east-1 `
  --log-group-name /ecs/praful-personal-website `
  --retention-in-days 7
```

The Express service was created with `aws ecs create-express-gateway-service` using a JSON request document. Its essential configuration was equivalent to:

```json
{
  "serviceName": "praful-personal-website",
  "cluster": "praful-personal-website",
  "infrastructureRoleArn": "<ECS Express infrastructure role ARN>",
  "executionRoleArn": "<ECS task execution role ARN>",
  "healthCheckPath": "/api/health",
  "primaryContainer": {
    "image": "<AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/praful-personal-website:latest",
    "containerPort": 8080,
    "awsLogsConfiguration": {
      "logGroup": "/ecs/praful-personal-website",
      "logStreamPrefix": "ecs"
    },
    "secrets": [
      {
        "name": "OPENROUTER_API_KEY",
        "valueFrom": "<Secrets Manager secret ARN>"
      }
    ]
  },
  "networkConfiguration": {
    "subnets": ["<public subnet in us-east-1a>", "<public subnet in us-east-1b>"]
  },
  "cpu": "256",
  "memory": "1024",
  "cpuArchitecture": "X86_64",
  "scalingTarget": {
    "minTaskCount": 1,
    "maxTaskCount": 1,
    "autoScalingMetric": "AVERAGE_CPU",
    "autoScalingTargetValue": 60
  }
}
```

To inspect the service and its endpoint:

```powershell
aws ecs describe-express-gateway-service `
  --profile personal-website --region us-east-1 `
  --service-arn "<ECS Express service ARN>"

aws ecs describe-services `
  --profile personal-website --region us-east-1 `
  --cluster praful-personal-website `
  --services praful-personal-website
```

One initial create command returned `null` for fields because its CLI query used the wrong response-field casing. The API had created the service successfully. The authoritative checks were `describe-express-gateway-service` and `describe-services`, not that empty filtered output.

## 9. Verify deployment

The load balancer may return 503 briefly while the Fargate task starts and becomes healthy. Check the service rollout and target health, then retry after the deployment has settled.

The public endpoint assigned by ECS is:

<https://pr-1c904381cbd24169b52c0d721d8e816a.ecs.us-east-1.on.aws>

Verify the homepage and health endpoint:

```powershell
curl.exe --fail --show-error https://pr-1c904381cbd24169b52c0d721d8e816a.ecs.us-east-1.on.aws/
curl.exe --fail --show-error https://pr-1c904381cbd24169b52c0d721d8e816a.ecs.us-east-1.on.aws/api/health
```

Verify chat without putting credentials in the client or command line:

```powershell
$body = @{
  messages = @(
    @{ role = "user"; content = "What is Praful Martis current role?" }
  )
} | ConvertTo-Json -Depth 5

Invoke-RestMethod `
  -Uri "https://pr-1c904381cbd24169b52c0d721d8e816a.ecs.us-east-1.on.aws/api/chat" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

All three endpoints—the homepage, `/api/health`, and `/api/chat`—were verified successfully over HTTPS after correcting the secret format and completing the ECS deployment.

### Useful non-secret diagnostics

```powershell
aws ecs describe-services `
  --profile personal-website --region us-east-1 `
  --cluster praful-personal-website `
  --services praful-personal-website

aws logs describe-log-streams `
  --profile personal-website --region us-east-1 `
  --log-group-name /ecs/praful-personal-website `
  --order-by LastEventTime --descending --max-items 5
```

Logs are safe to inspect for status codes and startup errors, but do not enable HTTP request-header/body logging for the OpenRouter authorization header or secret. The backend deliberately logs provider status codes rather than key values.

## 10. Update the application later

For code changes:

1. Edit and test the application locally.
2. Build the combined image.
3. Authenticate Docker to ECR using the `personal-website` SSO profile.
4. Tag and push the image to the existing repository.
5. In ECS, update the Express service to use the new image and wait for its deployment to complete.
6. Re-test the homepage, health route, and chat.

The core build/push commands are:

```powershell
npm run build
mvn -f backend/pom.xml test
docker build -t praful-personal-website:latest .

$AccountId = "<AWS_ACCOUNT_ID>"
$Region = "us-east-1"
$Registry = "$AccountId.dkr.ecr.$Region.amazonaws.com"
$Repository = "$Registry/praful-personal-website"

aws ecr get-login-password --profile personal-website --region $Region |
  docker login --username AWS --password-stdin $Registry
docker tag praful-personal-website:latest "${Repository}:latest"
docker push "${Repository}:latest"
```

Pushing a new `latest` image does not by itself guarantee that a running ECS task has restarted with it. Update/redeploy the ECS service from the console or the ECS Express Mode API, wait for the deployment to complete, then verify the public site again. Keep the existing secret reference intact when editing the service.

## 11. Cost, lifecycle, and security

- The service intentionally runs one Fargate task continuously behind an internet-facing load balancer. Fargate compute, the load balancer, public IPv4 usage, data transfer, log storage, ECR storage, and applicable taxes can incur ongoing costs.
- An earlier planning estimate for the always-on task and load balancer was roughly **$27/month**, before those additional usage-dependent charges. Treat this as a rough estimate, not a quote; prices and usage vary. Check the AWS Pricing Calculator and current regional prices for an estimate.
- Charges continue while the site is deployed, even when it receives little traffic. If you no longer want the site, delete the ECS Express service in the ECS console and confirm managed load-balancer resources are removed. Review ECR images, CloudWatch logs, and any retained resources afterward.
- The OpenRouter key is a server-side secret. Do not put it in React/Vite `VITE_*` variables, source files, commits, Docker `ARG`/`ENV`, image layers, screenshots, or logs.
- Use IAM Identity Center and the restricted `PersonalWebsiteOperator` profile for routine operations. Temporary account-wide admin access was removed after initial setup.
- `.env` is local-only, ignored by Git, and excluded by `.dockerignore`.

## 12. Development and deployment timeline

1. **Portfolio foundation:** Built the React/TypeScript portfolio and Spring Boot/Maven REST API from the résumé, GitHub projects, and LinkedIn profile.
2. **Design refinements:** Iterated on the deep-blue theme, font sizes, About copy, career timeline, title, wordmark, project links, contact information, and portrait.
3. **Local root-route fix:** Addressed the original Spring Boot root 404. The development app could redirect to Vite; the packaged production app now serves its bundled `index.html`.
4. **Digital Twin:** Added the floating chat UI, validated chat API, career-grounded system prompt, and server-side OpenRouter client.
5. **Model/rate-limit troubleshooting:** The initially requested `google/gemma-4-31b-it:free` endpoint was rate-limited (HTTP 429). The free NVIDIA Nemotron model was selected. It used the whole token budget for reasoning without returning text; limiting reasoning to 64 tokens while allowing a 512-token completion produced useful replies.
6. **Key-name correction:** Renamed the local environment variable to `OPENROUTER_API_KEY`; preserved the secret value and kept `.env` ignored by Git.
7. **Container preparation:** Bundled the production frontend into the Spring Boot JAR and added the multi-stage Dockerfile and `.dockerignore`.
8. **Version control:** Commit `406c869` (`Prepare Digital Twin for container deployment`) was pushed to `main`. `AGENTs.md` was then committed and pushed as `53912f9` (`Document project and AWS deployment progress`).
9. **Local Docker:** Built and smoke-tested `praful-personal-website:latest`. Corrected a host-port mapping mistake so the container could be reached at `localhost:8080`.
10. **AWS identity:** Confirmed the AWS CLI was available, chose IAM Identity Center instead of root credentials, enabled it, assigned the initial deployment permission, configured the named SSO profile, and verified the assumed account identity.
11. **ECR:** Confirmed the user-pushed `latest` image existed in `us-east-1` and matched the locally built image digest.
12. **ECS Express Mode:** Created the scoped execution and infrastructure roles, ECS cluster, CloudWatch log group, and one-task public HTTPS service.
13. **Production troubleshooting:** Waited for the initial 503s to clear; confirmed the public site and health route. Diagnosed the chat 401 as a JSON-wrapped secret, updated the existing secret to the matching raw key only after approval, forced a new deployment, and verified chat returned HTTP 200.
14. **Least privilege:** Created and assigned the `PersonalWebsiteOperator` permission set, verified the limited CLI role could inspect the service and ECR image, removed the temporary `AdministratorAccess` assignment, and reauthenticated with the restricted profile.
15. **Final checks:** Verified the ECS service was stable at one running task and the public homepage, `/api/health`, and `/api/chat` worked over HTTPS.

## 13. Repository and current state

- To save and publish a reviewed change, the repository used the standard sequence below. The actual progress-document commit was `53912f9`; the Docker/Digital Twin deployment-preparation commit was `406c869`.

  ```powershell
  git status --short
  git add DEVELOPMENT-TO-DEPLOYMENT.md README.md
  git diff --cached --check
  git commit -m "Document development to AWS deployment process" `
    -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
  git push origin main
  git status --short
  ```

- Production URL: <https://pr-1c904381cbd24169b52c0d721d8e816a.ecs.us-east-1.on.aws>
- ECR repository: `praful-personal-website` in `us-east-1`.
- ECS Express cluster/service: `praful-personal-website`.
- Current documented deployment image digest: `sha256:27cde0c19783d2242f0d619575aebc900cf8b3a3d1f38eabdb3c254ecc18022a`.
- Current local AWS CLI profile: `personal-website`, using the restricted `PersonalWebsiteOperator` permission set.
- The local `.env` and its key are not tracked or committed.
- Recent relevant commits: `406c869` for container/Digital Twin preparation and `53912f9` for the progress record.
