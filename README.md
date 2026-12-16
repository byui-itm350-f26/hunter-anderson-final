# Forge

Forge is a shared product workspace built with Node.js 22, Express 4 and Vue 3. Express serves the UI and local Vue runtime directly. No frontend build, database, accounts or external services are required.

## Explore Orbit

The demo starts with 16 issues for Orbit, a fictional collaborative document editor.

- Drag cards across four board columns or open an issue and change its status. Use the plus button in a column to create an issue there.
- Search by title, ID, description, label or assignee. Filter tasks and sort the list by priority, status or deadline.
- Check the dashboard for completion, distributions, upcoming deadlines and recent edits. The roadmap groups tasks by due month and keeps undated tasks under Unscheduled. Deadline comparisons use UTC days.
- Enable RICE in the task editor to estimate priority. Forge ranks tasks by reach × impact × (confidence percent / 100) / effort. For example, 100 users × 2 impact × 75% / 3 person-months gives 50. Unscored tasks appear last.

**Demo only.** Everyone shares one in-memory workspace. Refresh to see other visitors’ changes. Reset demo data replaces tasks and clears activity for everyone after confirmation. Restarting or redeploying also restores the sample data. There is no authentication or HTTPS. Avoid sensitive information.

## Local development

From the directory containing package.json, use Node.js 22 and run

```sh
npm ci
npm test
npm start
```

Open http://localhost:8080. GET /health returns {"status":"ok"}. Run npm run test:unit or npm run test:integration for individual suites.

The existing deployment retains its Signal resource names. To run the container locally

```sh
docker build -t signal:local .
docker run --rm -p 8080:8080 signal:local
```

## Deploy without the AWS console

1. Create the repository `byui-itm350-f26/hunter-anderson-final` in the course organization. If your organization does not allow repository creation, ask your instructor. Enable GitHub Actions if permitted.
2. Create a **public** Docker Hub repository named `signal-final` under your Docker Hub account. Generate a Docker Hub access token with read/write permissions.
3. In GitHub repository Settings > Secrets and variables > Actions, add secrets `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and, for temporary credentials, `AWS_SESSION_TOKEN`. Use authorized AWS course credentials with permission for EC2/VPC, SSM parameter reads and S3 state management. Never commit credentials. If temporary credentials expire, refresh the secrets. Follow course policy for credential access; no AWS console is needed by the workflows.
4. Add repository **variable** `TF_STATE_BUCKET` with a globally unique lowercase S3 bucket name (e.g. `hunter-anderson-signal-tfstate-<unique-suffix>`). The release creates and secures it using AWS CLI. Use the same bucket for every deployment.
5. Push project to a feature branch and open a PR to `main`. The Build workflow checks unit/integration tests, Terraform validation and Docker container health. Have a teammate review the PR if possible. Merge only when checks pass. On main push Build also publishes `YOUR_DOCKERHUB_USERNAME/signal-final:<full-commit-sha>`.
6. The Release workflow runs automatically after a successful main push Build. It bootstraps S3 state, runs Terraform plan/apply and waits for the public EC2 application to pass its health check. Open Actions > Release > latest successful run > Summary to find the live URL. The URL may change on subsequent releases because the instance is replaced to install the new immutable image. Use the newest successful URL.
7. Visit the URL, create and complete a test task, and take a screenshot. Submit the EC2 URL, screenshot, GitHub repository URL and Docker Hub repository URL.

### Example Git commands (PowerShell or Git Bash)

Create an empty repository first (do not add a remote README). From the extracted project folder:

```sh
git init -b main
git add README.md
git commit -m "Initialize final project"
git remote add origin https://github.com/byui-itm350-f26/hunter-anderson-final.git
git push -u origin main
git switch -c feature/signal-dashboard
npm install
git add .
git commit -m "Build Signal dashboard with automated testing and deployment"
git push -u origin feature/signal-dashboard
```

Then open the pull request. The initial README-only commit has no workflows; the feature branch introduces them. Configure branch protection and request a real code review when available. Do not fabricate reviews.

### Workflow design

PR → tests → Terraform validate → Docker build → smoke test. Main push repeats checks and publishes a commit-tagged image. Successful main Build → Release → S3 backend → Terraform provision → EC2 boots Docker → public HTTP smoke test. Release jobs are serialized. The workflow uses a public Docker Hub image so no registry credentials are stored on EC2. For a manual redeploy, run Release on main with `apply` only after Build published that commit.

### Costs and cleanup

EC2, EBS, public IPv4, S3 and networking can incur charges. Keep the application running until grading is finished. Then use Actions > Release > Run workflow (main) > `destroy`. The remote state bucket is intentionally retained; it contains versioned state and may have small storage charges. Delete it separately through AWS CLI only after confirming all managed infrastructure is gone and no further deployments are needed. A subsequent push to main may redeploy, so disable the workflow after cleanup if appropriate.

### Assignment submission

- EC2 URL: from successful Release summary
- Screenshot: browser displaying Forge on that EC2 URL
- Code: https://github.com/byui-itm350-f26/hunter-anderson-final
- Docker Hub: https://hub.docker.com/r/YOUR_DOCKERHUB_USERNAME/signal-final

The repository and Docker Hub links above are intended destinations, not proof that they have been created.
