## MODIFIED Requirements

### Requirement: Pipeline template set for Coolify
`catalyst pipeline` SHALL offer the `github/coolify` set. When it is chosen, the command records `pipeline: github/coolify` in the project lockfile and installs `.github/workflows/deploy.yml`, `backend/Dockerfile`, `backend/Dockerfile.dockerignore`, `frontend/Dockerfile` and `frontend/Dockerfile.dockerignore` through the same render, commit on `aurora/scaffold` and merge that `catalyst add` performs, with the same refusals: no lockfile, a running CLI that differs from the lockfile's `cliVersion`, or no `aurora/scaffold` branch stop the command before any git write. The command has no `--force` flag: an existing file is merged, never overwritten, and a conflict stops the command with the merge in progress and lists the conflicted files. The command MUST work from the published npm package.

#### Scenario: Existing Dockerfile
- **WHEN** `backend/Dockerfile` is committed with content of the project's own and the developer chooses `github/coolify`
- **THEN** the merge reports `backend/Dockerfile` as conflicted, the merge stays in progress, and no other file of the project is overwritten

#### Scenario: Installed from npm
- **WHEN** the CLI is installed from its npm package and the developer runs `catalyst pipeline` and chooses `github/coolify` in a project created by `catalyst new`
- **THEN** the five files are merged into the checked-out branch and the lockfile records `pipeline: github/coolify`

#### Scenario: Adoption of byte-identical files
- **WHEN** a project already commits the five files with the exact bytes of the running CLI's set and runs `catalyst pipeline` choosing `github/coolify`
- **THEN** the merge completes without conflict, the files are unchanged, and the lockfile records `pipeline: github/coolify`

#### Scenario: Lockfile at another CLI version
- **WHEN** the lockfile records `cliVersion: 3.1.0` and `catalyst pipeline` runs with CLI `3.2.0`
- **THEN** the command exits non-zero naming both versions and `catalyst upgrade`, and nothing is written

### Requirement: Workflow builds, publishes and deploys
The `github/coolify` workflow SHALL run on a push to `environments/<env>`. For each half (backend, frontend) that changed, or for both on the first push of the branch or when the push's previous commit is not present in the checkout (a force push replaced it), a build job runs the backend unit tests (backend only), builds the image from the generated Dockerfile with the repository root as build context, and pushes it to GHCR tagged with the commit sha and with the environment name. The build jobs run on `ubuntu-latest`. After its build job succeeds, a deploy job for that half runs the deploy command: `ssh` as the deploy account to `<ENV>_DEPLOY_SSH_HOST`:`<ENV>_DEPLOY_SSH_PORT`, with the key `<ENV>_DEPLOY_SSH_KEY` loaded into an agent from standard input, and strict host-key checking against `<ENV>_DEPLOY_SSH_KNOWN_HOSTS` only. The deploy job runs on the runner labels held as a JSON list by `<ENV>_DEPLOY_RUNNER`, or on `ubuntu-latest` when that variable is absent; it takes no artifact from the build job, and it holds no step other than the deploy command. A deploy job does not run when its build job was skipped or failed. The run MUST fail when a test fails, when the image cannot be built or pushed, when the SSH connection fails, or when the deploy command exits non-zero. The frontend build uses the Angular configuration `<ENV>_FRONT_ENV_CONFIGURATION`.

#### Scenario: Backend change deployed
- **WHEN** a commit that changes only `backend/` is pushed to `environments/dev`
- **THEN** the backend image is pushed as `<sha>` and `dev`, the backend is deployed in Coolify, the frontend is neither built nor deployed, and the run succeeds

#### Scenario: Force push deploys both halves
- **WHEN** `environments/dev` is force-pushed so that the push's previous commit no longer exists in the checkout
- **THEN** the change detection reports both halves as changed, both are built and deployed, and the change detection does not fail

#### Scenario: Failed deployment fails the run
- **WHEN** the backend container never passes its health check after a deployment
- **THEN** the workflow run fails, and its log shows the deployment's final status printed by the deploy command

#### Scenario: Run from a GitHub-hosted runner
- **WHEN** `<ENV>_DEPLOY_RUNNER` is absent and the workflow runs against a server provisioned by the CLI
- **THEN** the deploy job runs on `ubuntu-latest`, reaches the server on its declared SSH port, the deployment finishes, and the runner's address is not banned by the server's `fail2ban`

#### Scenario: Run through the self-hosted runner
- **WHEN** environment `prod` declares `runner: true`, its server is reachable only through a VPN and has outbound HTTPS to GitHub and GHCR, and a commit that changes `frontend/` is pushed to `environments/prod`
- **THEN** the frontend image is built and pushed on `ubuntu-latest`, the deploy job runs on the self-hosted runner `<project>-prod`, the deploy command reaches `<ENV>_DEPLOY_SSH_HOST` with the same deploy key and forced command, and the run succeeds

#### Scenario: Failed build skips the deploy
- **WHEN** a backend unit test fails on a push to `environments/dev`
- **THEN** the build job fails, the backend deploy job does not run, and the run fails
