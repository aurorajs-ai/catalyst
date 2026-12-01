# Spec Delta

## ADDED Requirements

### Requirement: Deploy runner is declared per environment
Each environment MAY declare `runner`, a boolean that defaults to `false`. `runner: true` declares that the environment's deploy jobs run on a self-hosted runner installed on the environment's server; `false` or absence keeps them on a GitHub-hosted runner. A value that is not `true` or `false` MUST be reported with the other declaration errors, in the same single error, before any credential is read or remote action is taken.

#### Scenario: Non-boolean runner
- **WHEN** environment `prod` declares `runner: "yes"` and `catalyst provision --env prod` runs
- **THEN** the command exits non-zero before any remote action, and the error names `environments.prod.runner` and states that true or false is required

#### Scenario: Runner not declared
- **WHEN** environment `dev` declares no `runner` and `catalyst provision --env dev` runs
- **THEN** no runner is installed on the server, no runner is registered in `project.repo`, and `DEV_DEPLOY_RUNNER` is not set

### Requirement: Provision points the deploy jobs at the declared runner
When an environment declares `runner: true`, `catalyst provision` SHALL set the GitHub variable `<ENV>_DEPLOY_RUNNER` in `project.repo` to the JSON list `["self-hosted","<project>-<env>"]`, after the server layer has registered that runner. The variable MUST be written only when its value differs from the one GitHub holds. A second run with nothing changed reports zero changed items, also with `runner: true`.

#### Scenario: Runner declared
- **WHEN** project `acme` declares `runner: true` for environment `prod` and `catalyst provision --env prod` runs
- **THEN** a self-hosted runner named `acme-prod` with the label `acme-prod` is registered in `project.repo` and online, and `PROD_DEPLOY_RUNNER` holds `["self-hosted","acme-prod"]`

#### Scenario: Second run with a runner
- **WHEN** `catalyst provision --env prod` runs twice in a row with `runner: true` and nothing changed
- **THEN** the second run reports zero changed items, registers no new runner and rewrites no GitHub variable

### Requirement: An undeclared runner is removed
For each environment of the run that does not declare `runner: true`, `catalyst provision` SHALL leave no runner of that environment: it removes the runner from the server, deregisters `<project>-<env>` from `project.repo` and deletes `<ENV>_DEPLOY_RUNNER`. The GitHub steps run only when that variable exists, and the runner goes before the variable. Environments outside the run are left untouched.

#### Scenario: Runner switched off
- **WHEN** environment `prod` had been provisioned with `runner: true`, its declaration changes to `runner: false` and `catalyst provision --env prod` runs
- **THEN** the runner `<project>-prod` is no longer registered in `project.repo`, `PROD_DEPLOY_RUNNER` no longer exists, the server holds no runner service, user or directory for that environment, and the next deploy job of `prod` runs on `ubuntu-latest`

#### Scenario: Variable absent
- **WHEN** environment `dev` declares no `runner` and `DEV_DEPLOY_RUNNER` does not exist in `project.repo`, and `catalyst provision --env dev` runs with a `gh` that has write access but not admin rights
- **THEN** no runner API is called, nothing about a runner is reported, and the command does not fail because of the missing admin rights

#### Scenario: Variable present
- **WHEN** `PROD_DEPLOY_RUNNER` exists, environment `prod` no longer declares `runner: true`, and `catalyst provision --env prod` runs
- **THEN** the runner `<project>-prod` is deregistered when it is registered, and `PROD_DEPLOY_RUNNER` is deleted after it; when no such runner is registered, only the variable is deleted

#### Scenario: Other environment untouched
- **WHEN** environments `dev` and `prod` both declare `runner: true`, `prod` switches to `runner: false`, and `catalyst provision --env prod` runs
- **THEN** the runner of `dev` stays registered and running, and `DEV_DEPLOY_RUNNER` is unchanged

### Requirement: The self-hosted runner holds the minimum
The runner that provisioning installs SHALL run only the deploy jobs' SSH deploy step: the workflow MUST NOT run checkout, dependency installation, tests, image builds or third-party actions on it. Its system account MUST NOT belong to the `docker` group and MUST hold no sudo rights, so it cannot read the deploy token file, Coolify's files or the runtime variables of any application.

#### Scenario: Runner account cannot reach Docker
- **WHEN** a command runs on the server as the runner's system account
- **THEN** it cannot talk to the Docker daemon, cannot run `sudo`, and cannot read the deploy token file of any deploy identity

#### Scenario: Only the deploy step reaches the runner
- **WHEN** a push to `environments/prod` runs the workflow and `PROD_DEPLOY_RUNNER` is set
- **THEN** the jobs that check out code, install dependencies, run tests and build images run on `ubuntu-latest`, and the self-hosted runner runs only the deploy jobs

## MODIFIED Requirements

### Requirement: Workflow builds, publishes and deploys
The `github/coolify` workflow SHALL run on a push to `environments/<env>`. For each half (backend, frontend) that changed, or for both on the first push of the branch, a build job runs the backend unit tests (backend only), builds the image from the generated Dockerfile with the repository root as build context, and pushes it to GHCR tagged with the commit sha and with the environment name. The build jobs run on `ubuntu-latest`. After its build job succeeds, a deploy job for that half runs the deploy command: `ssh` as the deploy account to `<ENV>_DEPLOY_SSH_HOST`:`<ENV>_DEPLOY_SSH_PORT`, with the key `<ENV>_DEPLOY_SSH_KEY` loaded into an agent from standard input, and strict host-key checking against `<ENV>_DEPLOY_SSH_KNOWN_HOSTS` only. The deploy job runs on the runner labels held as a JSON list by `<ENV>_DEPLOY_RUNNER`, or on `ubuntu-latest` when that variable is absent; it takes no artifact from the build job, and it holds no step other than the deploy command. A deploy job does not run when its build job was skipped or failed. The run MUST fail when a test fails, when the image cannot be built or pushed, when the SSH connection fails, or when the deploy command exits non-zero. The frontend build uses the Angular configuration `<ENV>_FRONT_ENV_CONFIGURATION`.

#### Scenario: Backend change deployed
- **WHEN** a commit that changes only `backend/` is pushed to `environments/dev`
- **THEN** the backend image is pushed as `<sha>` and `dev`, the backend is deployed in Coolify, the frontend is neither built nor deployed, and the run succeeds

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

### Requirement: Deployment is documented end to end
`packages/cli/README.md` SHALL contain a guide that takes a project from `catalyst new` and `catalyst add identity` to running frontend and backend on a Coolify server. A developer following only the guide succeeds. The guide covers:
- every prerequisite: server, GitHub repository, optional domains with their DNS records (IONOS through the CLI, or by the developer), `gh` and `sops` on the laptop, the age key and `.sops.yaml`, a registry token with read access to packages;
- the reachability condition: with `runner` undeclared, the server's SSH port must be reachable from GitHub-hosted runners; a server reachable only through a VPN needs `runner: true` and outbound HTTPS to `github.com`, `api.github.com`, `*.actions.githubusercontent.com`, `results-receiver.actions.githubusercontent.com`, `*.blob.core.windows.net`, `objects.githubusercontent.com`, `objects-origin.githubusercontent.com`, `github-releases.githubusercontent.com`, `github-registry-files.githubusercontent.com`, `release-assets.githubusercontent.com`, `ghcr.io` and `pkg-containers.githubusercontent.com`, and `gh` authenticated with admin rights on the repository (the list follows GitHub's "Accessible domains by function", https://docs.github.com/en/actions/reference/runners/self-hosted-runners; GitHub may change it);
- what `runner: true` installs on the server, and its security posture: the runner runs only the deploy step, its account is outside the `docker` group and has no sudo rights, and it opens no inbound port;
- every `aurora.yaml` key that the Coolify provider reads, shown inline in the guide;
- every environment variable the CLI reads;
- the backend variables the developer must put in the encrypted file, including `APP_CORS_ORIGIN`, `TRUST_PROXY`, the mailer settings that `identity` requires, and `LOGGER_ERROR_LOG_PATH`/`LOGGER_CONSOLE_LOG_PATH` with values under the image's log directory;
- the security notes: Coolify writes the runtime variables in clear to a root-only file on the server at each deployment;
- the frontend environment file that holds the backend's absolute public URL. `environment.api` is an object with `graphql` and `rest` (the backend URL plus `/graphql` and `/api`). Without a declared domain, the guide shows how to copy the generated `http://` URLs printed by the first `provision` into that file and into `APP_CORS_ORIGIN`, then run `env encrypt`, commit and `provision` again before the first `deploy`, and states that this case serves HTTP only;
- the commands in order, including the repository and its remote: `pipeline`, `env encrypt`, `provision`, `deploy`;
- a mail sink for testing, marked as for testing only.

#### Scenario: Following the guide
- **WHEN** a developer creates a project with `catalyst new` and `catalyst add identity` and follows only the guide against a provisioned server
- **THEN** the frontend loads at its public URL, a login through `identity` succeeds against the backend's public URL, and no step outside the guide was needed

#### Scenario: Server behind a VPN
- **WHEN** a developer follows only the guide for a server reachable only through a VPN, with outbound HTTPS to GitHub and GHCR
- **THEN** the guide leads them to declare `runner: true`, and the first push to `environments/<env>` deploys both halves
