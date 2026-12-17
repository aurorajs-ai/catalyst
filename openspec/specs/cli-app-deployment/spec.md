# cli-app-deployment Specification

## Purpose
Lets a developer run an application created with `catalyst new` on a server prepared by `cli-server-provisioning`, driven only by what the root `aurora.yaml` declares. The CLI creates the Coolify resources and the deploy trigger. The developer's GitHub Actions workflow builds the images and starts each deployment.

## Requirements

### Requirement: Application layer is declared, never inferred
When `deployment.provider` is `coolify`, `catalyst provision` SHALL create application resources only from these declarations of each selected environment:
- `back.domain` and `front.domain` (optional): the public domains of the backend and the frontend;
- `deployment.dns.provider` (optional, accepted value `ionos`), together with `back.dns_zone`/`front.dns_zone`: the DNS records of the declared domains;
- `back.database` with `type: postgresql`, `name` and `user`: a PostgreSQL database;
- `back.redis: true`: a Redis database;
- `project.repo`: the GitHub repository whose GHCR images the applications pull (`ghcr.io/<project.repo>/backend` and `ghcr.io/<project.repo>/frontend`, lowercased), and that holds the deploy trigger's secrets and variables.

A resource whose declaration is absent MUST NOT be created, and the CLI MUST NOT read installed packages, the git remote or any other source to decide it. Each environment MUST declare `back` and `front`. `back.database.type` MUST be `postgresql`, and `back.redis`, when present, MUST be `true` or `false`. Environment names and `project.name` MUST match `^[a-z][a-z0-9-]*$`: with a dot between them they form the deploy identity `<project>.<env>` (requirement "CI reaches the server through a restricted deploy key").

When `deployment.dns.provider` is declared:
- every target with a `domain` MUST also declare its `dns_zone`;
- the server host MUST be an IPv4 address.

A `dns_zone` declared on a target without `deployment.dns.provider` MUST be a validation error, raised before any credential is read, with this message shape: `environments.prod.back.dns_zone is declared, but deployment.dns.provider is not. Declare deployment.dns.provider, or remove dns_zone.`

Every missing or malformed declaration MUST be reported, all of them in one error, before any remote action. An unknown `deployment.dns.provider` value MUST stop the command before any credential is read, with an error that names the key and lists the accepted values.

#### Scenario: Redis declared
- **WHEN** environment `prod` declares `back.redis: true` and `catalyst provision --env prod` runs
- **THEN** a Redis database exists in the Coolify environment `prod`, and the backend receives `REDIS_HOST`, `REDIS_PORT` and `REDIS_PASSWORD` that point to it

#### Scenario: Redis not declared
- **WHEN** environment `dev` declares no `back.redis` and its backend package list includes the queue manager
- **THEN** no Redis database is created, and the CLI sets no `REDIS_*` variable

#### Scenario: Unsupported database type
- **WHEN** `deployment.provider` is `coolify` and `back.database.type` is `mysql`
- **THEN** the command exits non-zero before any remote action, and the error names `back.database.type` and the accepted value `postgresql`

#### Scenario: Several declarations missing
- **WHEN** `deployment.dns.provider` is `ionos`, environment `dev` declares `front.domain` without `front.dns_zone`, and environment `Prod_1` is selected
- **THEN** the command exits non-zero before any remote action, and a single error lists `environments.dev.front.dns_zone` and the invalid environment name `Prod_1`

#### Scenario: Unknown DNS provider
- **WHEN** `deployment.dns.provider` is `cloudflare`
- **THEN** the command exits non-zero before any credential is read or remote action is taken, and the error names `deployment.dns.provider` and the accepted value `ionos`

#### Scenario: Zone without a DNS provider
- **WHEN** environment `prod` declares `back.dns_zone` and `deployment.dns.provider` is not declared
- **THEN** the command exits non-zero before any credential is read or remote action is taken, with the error `environments.<env>.back.dns_zone is declared, but deployment.dns.provider is not. Declare deployment.dns.provider, or remove dns_zone.`

### Requirement: Public URL and DNS follow the declarations
For each application, `catalyst provision` SHALL apply exactly one of three cases, chosen only by the declarations:
1. **`domain` declared, and `deployment.dns.provider: ionos` declared.** The CLI upserts the A record `<domain>` → `server.host` in `dns_zone` through the DNS provider, before it sets the domain on the application. The application's public URL is `https://<domain>`. `IONOS_API_KEY` is required only in this case. When it is missing, the command stops before any remote action, naming the variable.
2. **`domain` declared, no DNS provider.** The CLI sets the domain on the application and makes no DNS call. The developer owns the record. The public URL is `https://<domain>`.
3. **No `domain`.** The CLI asks Coolify to generate the application's domain, and the public URL is the one Coolify assigns. It is served over plain HTTP: Coolify issues no certificate for a generated domain, so HTTPS needs a declared domain.

At the end of the run, the CLI prints each application's public URL. The URL of a declared `domain` is served with a TLS certificate from Let's Encrypt. A second run with unchanged declarations makes no DNS change and reports none.

#### Scenario: Domain with IONOS
- **WHEN** `back.domain` is `api.example.com`, `back.dns_zone` is `example.com`, `deployment.dns.provider` is `ionos`, `server.host` is `203.0.113.10` and `IONOS_API_KEY` is set
- **THEN** the A record `api.example.com` → `203.0.113.10` exists in the zone, the backend application serves `https://api.example.com`, and a second run reports the record unchanged

#### Scenario: Domain without a DNS provider
- **WHEN** `back.domain` is declared and `deployment.dns.provider` is not
- **THEN** the backend application serves that domain, no DNS API is called, and `IONOS_API_KEY` is not read

#### Scenario: Missing IONOS key
- **WHEN** case 1 applies and `IONOS_API_KEY` is not set
- **THEN** the command exits non-zero before any remote action, and the error names `IONOS_API_KEY`

#### Scenario: Generated domain
- **WHEN** an environment declares no `back.domain` and no `front.domain`
- **THEN** both applications are created with a domain generated by Coolify, the run prints both public URLs, and no DNS call is made

### Requirement: Provision creates the application layer after the server layer
For each selected environment, `catalyst provision` with provider `coolify` SHALL apply the server layer first and then leave, on that environment's server, this state:
- a Coolify project named after `project.name`, with a Coolify environment named after the `aurora.yaml` environment;
- the declared PostgreSQL database, and the declared Redis database, not reachable from outside the server;
- a backend application and a frontend application of type docker image, pulling `<image>:<environment name>`;
- each application served at its public URL (requirement "Public URL and DNS follow the declarations");
- a health check on each application: `GET /api/health` on the backend, `GET /` on the frontend;
- a persistent volume for the backend's uploaded-file directories `public/` and `private/`, kept across deployments;
- every container of the environment restarting by itself after a server reboot.

No application is deployed by `provision`: the first deployment comes from the workflow. When an environment fails, the command MUST stop with a non-zero exit, naming the environment and the server, and MUST NOT continue with the next environment.

#### Scenario: Fresh environment
- **WHEN** `catalyst provision --env dev` runs against a server prepared by the server layer, with `back.database` and `back.redis: true` declared
- **THEN** the project, the environment `dev`, the PostgreSQL and Redis databases and both applications exist in Coolify, and the command exits zero

#### Scenario: Server reboot
- **WHEN** the server reboots after a successful deployment
- **THEN** the frontend, the backend, PostgreSQL and the declared Redis run again without any manual action, and `GET /api/health` at the backend's public URL answers 200

#### Scenario: Uploaded files survive a deployment
- **WHEN** a file is uploaded through the backend and a new deployment of the backend completes
- **THEN** the file is still served by the backend

### Requirement: Runtime configuration comes from SOPS and the created resources
The backend's runtime configuration SHALL be the union of two disjoint sets of variables:
- the variables of the SOPS-encrypted file `<back.dir>/<back.dot_env_enc>` (defaults `backend` and `.env.<env>.enc`), decrypted on the machine that runs the CLI with the age key from `SOPS_AGE_KEY_FILE`, or `<back.dir>/.keys/age.txt` when that variable is unset;
- the variables that the CLI derives: `OAUTH_PRIVATE_KEY` and `OAUTH_PUBLIC_KEY` (the key contents) always; `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD` and `DATABASE_SCHEMA` when `back.database` is declared; and `REDIS_HOST`, `REDIS_PORT` and `REDIS_PASSWORD` when `back.redis: true` is declared.

When the decrypted file declares a variable that the CLI derives for that environment, provisioning MUST stop before any remote action. The error MUST name the variable and the encrypted file. The variables MUST be stored as the application's Coolify variables, and the application MUST hold exactly that union. Coolify encrypts them in its database, and itself writes them in clear to a root-only file on the server at each deployment. A variable added by other means is removed. When the configuration of an application that has already been deployed changes, the command MUST state that the new values apply at the next deployment. The encrypted file and the age key MUST be read before any remote action, so that a missing file or key fails the run before the server changes.

#### Scenario: Variable owned by a declared resource
- **WHEN** `back.database` is declared and `backend/.env.prod.enc` contains `DATABASE_HOST=localhost`
- **THEN** the command exits non-zero before any remote action, and the error names `DATABASE_HOST` and `backend/.env.prod.enc`

#### Scenario: External database
- **WHEN** `back.database` is not declared and the encrypted file declares `DATABASE_HOST`
- **THEN** no database is created, and the backend receives the `DATABASE_HOST` value of the encrypted file

#### Scenario: Missing age key
- **WHEN** `SOPS_AGE_KEY_FILE` is unset and `backend/.keys/age.txt` does not exist
- **THEN** the command exits non-zero before any remote action, and the error names both locations

#### Scenario: Variable added by hand in Coolify
- **WHEN** someone added the variable `DEBUG=1` to the backend application in the Coolify dashboard and provisioning runs again
- **THEN** `DEBUG` is removed from the application, and the run reports it as changed

### Requirement: OAuth key pair reaches the backend container
The CLI SHALL deliver to the backend application of each environment the OAuth key pair read from `<back.dir>/.keys/oauth-private.<env>.key` and `<back.dir>/.keys/oauth-public.<env>.key`. It MUST NOT use the pair of another environment, a pair whose file names carry no environment, or a pair outside `<back.dir>/.keys/`. When either file is missing and the backend application already holds `OAUTH_PRIVATE_KEY`, the CLI MUST stop before writing any file or variable, with an error that names the missing files. When both files are missing and the application holds no `OAUTH_PRIVATE_KEY`, the CLI generates an RSA pair into those files, creating `<back.dir>/.keys/` when it does not exist, and uploads it. The CLI MUST NOT overwrite an existing key file.

`catalyst keys --env <env>` SHALL generate the pair of one environment declared in `aurora.yaml` into those same files, without any remote action. It MUST fail without writing when a key file of that environment exists or the environment is not declared, and it MUST warn that uploading the pair replaces the one the environment already uses.

Before the backend starts, the container writes the two keys to the files named by `OAUTH_PRIVATE_KEY_PATH` and `OAUTH_PUBLIC_KEY_PATH`. The image gives both variables a default, and the encrypted file may override them. The backend process MUST NOT receive the key contents as environment variables, and the image MUST NOT contain the keys.

#### Scenario: Keys present
- **WHEN** both key files exist and the backend is deployed
- **THEN** the backend signs and verifies tokens with that pair, and `GET /.well-known/jwks.json` at the backend's public URL returns the public key

#### Scenario: Two environments share the backend directory
- **WHEN** `development` and `quality` declare the same `back.dir`, each with its own key files, and provisioning runs for both
- **THEN** each backend application receives the pair named after its environment

#### Scenario: Pair missing for an environment that already holds keys
- **WHEN** the backend application of `quality` holds `OAUTH_PRIVATE_KEY`, and `<back.dir>/.keys/` holds only the pair of `development` or a pair without an environment in its names, or the pair of `quality` is in `<back.dir>/` outside `.keys/`
- **THEN** the command exits non-zero naming `<back.dir>/.keys/oauth-private.quality.key` and `<back.dir>/.keys/oauth-public.quality.key`, and no file and no variable changes

#### Scenario: New environments
- **WHEN** two environments hold no OAuth keys in Coolify and have no key files, and provisioning runs
- **THEN** a pair is generated into the files of each environment and uploaded, and the two pairs differ

#### Scenario: Pair generated by hand
- **WHEN** `catalyst keys --env quality` runs and `quality` has no key files
- **THEN** `oauth-private.quality.key` (mode `0600`) and `oauth-public.quality.key` exist in `<back.dir>/.keys/`, and the next provisioning uploads that pair

### Requirement: Coolify API access uses a per-run credential
Every run that needs the Coolify API SHALL create an API token over the SSH connection, use it for that run only, and revoke it before the command exits, also when the run fails. The token MUST NOT be stored on the developer's machine, in the repository or in GitHub. The CLI MUST reach the API from the server itself, so port 8000 stays closed.

#### Scenario: Token revoked after a failure
- **WHEN** provisioning fails after the token was created
- **THEN** the command exits non-zero, and the token no longer authenticates against the Coolify API

### Requirement: Deploy token stays on the server
For each environment, provisioning SHALL ensure a Coolify token named after the environment, whose abilities are limited to deploying and, when deployment status needs it, non-sensitive reads. It never holds a write, sensitive-read or root ability. The token MUST be created and stored on the server without crossing the SSH channel back to the machine that runs the CLI. It is kept in a file owned by the deploy account and readable by that account only, beside a file that holds the environment's backend and frontend application identifiers. A new token MUST be issued only when the Coolify token or its file is missing, and the previous token of that environment MUST then be revoked. The token MUST NOT be stored in GitHub, on the developer's machine or in the repository.

#### Scenario: Token file deleted on the server
- **WHEN** the token file of environment `prod` was deleted and provisioning runs
- **THEN** a new token is written to the file, the previous token no longer authenticates, and the run reports the deploy trigger as changed

#### Scenario: Deploy token cannot change resources
- **WHEN** the deploy token is used to change an application's configuration through the Coolify API
- **THEN** the API rejects the request

### Requirement: CI reaches the server through a restricted deploy key
For each environment, provisioning SHALL ensure an SSH key pair whose private half is stored only as the GitHub secret `<ENV>_DEPLOY_SSH_KEY` in `project.repo`, and whose public half is the entry of that project and environment, the deploy identity `<project>.<env>`, in the deploy account's `authorized_keys`. All server-side deploy state (the entry's comment and forced-command argument, the deploy token's name and file, and the application-uuid file) MUST be keyed by that identity, so two projects that share a server and an environment name never overwrite each other. Provisioning MUST keep every `authorized_keys` entry that is not its own project's untouched, and an entry of the earlier `<env>`-only format, which belongs to no project, is removed by the next provision and reported by the audit. The key pair MUST be generated in memory on the machine that runs the CLI. The private half MUST reach GitHub only through the standard input of `gh`, and MUST NOT be written to disk or to the repository. Provisioning SHALL also set these GitHub variables, where `<ENV>` is the environment name in uppercase with every `-` replaced by `_` (`qa-eu` gives `QA_EU`):
- `<ENV>_DEPLOY_SSH_HOST` and `<ENV>_DEPLOY_SSH_PORT`: from the environment's server declaration;
- `<ENV>_DEPLOY_SSH_KNOWN_HOSTS`: the server's host public keys, read over the CLI's authenticated SSH connection, as `known_hosts` lines;
- `<ENV>_DEPLOY_SSH_KEY_FINGERPRINT`: the fingerprint of the public half;
- `<ENV>_FRONT_ENV_CONFIGURATION`: `front.env_configuration`, default the environment name.

A new key pair MUST be issued only when the server holds no entry for the environment, when the GitHub secret is missing, or when the fingerprint variable differs from the server entry. Issuing it MUST replace the environment's server entry, so the previous private key no longer logs in.

The deploy command MUST NOT open a shell, allocate a terminal, forward ports or agents, or run any other command. It accepts exactly one word from the client, `backend` or `frontend`, and rejects anything else without contacting Coolify. It deploys that application of the project and environment fixed in its `authorized_keys` entry, waits for the deployment to end, prints its status, and exits zero only when the deployment finished.

#### Scenario: Two projects on one server
- **WHEN** project `alpha` has been provisioned for environment `prod` on a server, and project `beta`, which also declares `prod`, is then provisioned on the same server
- **THEN** the server holds both entries (`alpha.prod` and `beta.prod`), both token files and both apps files, `alpha`'s key still deploys `alpha`'s applications and `beta`'s key deploys `beta`'s, and neither run changed the other project's files, token or entry
- **AND** the server holds one `ghcr.io` credential, `/root/.docker/config.json`, shared by every project on it: a later provision with its own `CATALYST_GHCR_TOKEN` replaces it, so projects that share a server need a token that can read the packages of all of them

#### Scenario: Secret deleted on GitHub
- **WHEN** `PROD_DEPLOY_SSH_KEY` was deleted from the repository and provisioning runs
- **THEN** a new key pair is issued, the secret and the fingerprint variable hold the new key, the server entry for `prod` holds the new public half, and the previous private key no longer logs in

#### Scenario: Shell refused
- **WHEN** someone holding the deploy key runs `ssh catalyst-deploy@<server>` with no command, `ssh … sh`, `ssh -L 9000:localhost:8000 …` or `scp`
- **THEN** no shell opens, no port is forwarded, no file is copied, and Coolify receives no call

#### Scenario: Strict host key checking
- **WHEN** the workflow connects to the server with `<ENV>_DEPLOY_SSH_KNOWN_HOSTS` as its only known hosts and the server presents a different host key
- **THEN** the connection is refused and the job fails

### Requirement: Server pulls private images with a declared credential
The server SHALL authenticate to `ghcr.io` with the token supplied in the `CATALYST_GHCR_TOKEN` environment variable, so that Coolify can pull the private images. When the variable is unset and the server holds no `ghcr.io` credential, provisioning MUST stop before creating any application, and the error MUST name the variable and the scope it needs (read access to packages). When a credential is already present and the variable is unset, the existing credential is kept.

#### Scenario: Credential missing on a fresh server
- **WHEN** `CATALYST_GHCR_TOKEN` is unset and the server has never logged in to `ghcr.io`
- **THEN** the command exits non-zero before creating any application, and the error names `CATALYST_GHCR_TOKEN`

### Requirement: Secrets are never exposed by the deployment flow
The deployment flow handles these secrets: the decrypted runtime variables, the OAuth private key, the age key, the per-run and deploy Coolify tokens, the private deploy key, the database and Redis passwords, and the registry token. None of them SHALL appear in any of these places:
- a process argument list, local or remote;
- an environment variable of a process the CLI spawns, except a variable the receiving tool reads as its documented secret input;
- the CLI log file or console output;
- a GitHub variable or a workflow log;
- a file written in clear text by the CLI.

The repository MUST contain them only encrypted (`.env.<env>.enc`). The clear-text copies allowed are those kept by the tools that own them, plus one file on the server:
- Docker's registry credential file on the server (root only);
- Coolify's own database (root only);
- the key files inside the backend container;
- the developer's own OAuth key files `<back.dir>/.keys/oauth-{private,public}.<env>.key`, gitignored, which the application layer reads or generates; the private one has mode `0600`;
- the deploy token file, readable only by the deploy account.

#### Scenario: Secrets absent from argv and logs
- **WHEN** provisioning runs with every secret above in play
- **THEN** no secret value appears in the argument list of any process on the laptop or on the server during the run, in `aurora-deploy.log`, or in console output

#### Scenario: CI never sees runtime secrets
- **WHEN** the workflow runs for environment `prod`
- **THEN** it reads only `PROD_DEPLOY_SSH_KEY` and the GitHub-provided token as secrets, and no runtime variable of the backend and no Coolify token reaches the runner

### Requirement: Re-running provision is idempotent
A second `catalyst provision` run with an unchanged `aurora.yaml`, unchanged encrypted file and unchanged key files SHALL report zero changed items for the application layer. It MUST NOT create a resource that exists, MUST NOT issue a new deploy token or deploy key, MUST NOT rewrite a GitHub secret or variable, and MUST NOT redeploy or restart an application. The per-run API token is not part of the declared state.

When the configuration of an application that already had a finished deployment changes, the run SHALL name that application and state that the change applies at its next deployment. A change to `front.env_configuration` is the exception: its value is built into the frontend image, so only a push to `environments/<env>` that changes `frontend/` applies it, and the run MUST NOT offer a redeploy from the Coolify dashboard as a remedy for it.

#### Scenario: Second run
- **WHEN** `catalyst provision --env prod` runs twice in a row with nothing changed
- **THEN** the second run reports zero changed items for the server layer and for the application layer

#### Scenario: Changed variable
- **WHEN** one value in the encrypted file changes and provisioning runs again
- **THEN** only that variable is reported as changed, and the run names the application and states that it applies at that application's next deployment (a push to `environments/<env>` that changes its folder, or a redeploy from the Coolify dashboard)

#### Scenario: Changed frontend build configuration on a deployed frontend
- **WHEN** `front.env_configuration` changes for a frontend that already had a finished deployment, and provisioning runs again
- **THEN** the run names the frontend application and `env_configuration`, states that only a push to `environments/<env>` that changes `frontend/` applies it because the value is built into the image, and does not offer a dashboard redeploy for it

#### Scenario: Changed domain of a deployed application
- **WHEN** the declared `front.domain` changes on an application that already had a finished deployment, and provisioning runs again
- **THEN** the domain is updated, and the run names the frontend application as waiting for its next deployment. The command deploys nothing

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

### Requirement: Backend container starts under PM2
The backend image SHALL start the compiled backend with PM2's container runtime: `pm2-runtime start dist/src/main.js`, from the backend's directory, on the port the application declares. The container MUST log PM2's `online` line for the application and the backend's `Nest application successfully started` line, and `GET /api/health` MUST answer 200. Coolify's health check runs inside the container, so the image MUST contain a shell and an HTTP client. The image MUST contain the backend's `package.json` and every `.graphql` schema file that the backend loads at runtime.

#### Scenario: Container start
- **WHEN** the backend application of a `catalyst new` + `catalyst add identity` project is deployed
- **THEN** the container log shows PM2's `App [main:0] online` followed by `[NestApplication] Nest application successfully started`, `GET /api/health` answers 200, and Coolify's health check passes

### Requirement: Deployment artifacts are product-agnostic
The files of the `github/coolify` template set, and the resources and variables that `catalyst provision` creates, SHALL name no bounded context or product module. They may refer only to the framework's own names (`backend`, `frontend`, `aurora-back`, `aurora-front`) and to the values declared in `aurora.yaml`.

#### Scenario: No context name in the templates
- **WHEN** the template set is searched for the name of every bounded context in the monorepo (`backend/src/@app/*`)
- **THEN** no match is found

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
