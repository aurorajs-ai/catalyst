# aurora-catalyst-cli

A new CLI generated with oclif

[![oclif](https://img.shields.io/badge/cli-oclif-brightgreen.svg)](https://oclif.io)
[![Version](https://img.shields.io/npm/v/aurora-catalyst-cli.svg)](https://npmjs.org/package/aurora-catalyst-cli)
[![Downloads/week](https://img.shields.io/npm/dw/aurora-catalyst-cli.svg)](https://npmjs.org/package/aurora-catalyst-cli)

<!-- toc -->
* [aurora-catalyst-cli](#aurora-catalyst-cli)
* [Usage](#usage)
* [Commands](#commands)
* [Command Topics](#command-topics)
* [Sheets (Google Sheets Sync)](#sheets-google-sheets-sync)
* [List configured bounded contexts](#list-configured-bounded-contexts)
* [Validate connection to a spreadsheet](#validate-connection-to-a-spreadsheet)
* [Push YAML schemas to Google Sheets](#push-yaml-schemas-to-google-sheets)
* [Pull from Google Sheets to YAML files](#pull-from-google-sheets-to-yaml-files)
* [Show differences between YAML and Sheets](#show-differences-between-yaml-and-sheets)
* [Deploy](#deploy)
* [Deploy all environments](#deploy-all-environments)
* [Deploy only dev](#deploy-only-dev)
* [Dry run — show what would be pushed without executing](#dry-run--show-what-would-be-pushed-without-executing)
* [Custom config path](#custom-config-path)
* [Provision Setup](#provision-setup)
* [Global passwords (used as fallback for all environments)](#global-passwords-used-as-fallback-for-all-environments)
* [Per-environment passwords (take priority over global)](#per-environment-passwords-take-priority-over-global)
* [DEV_FTP_PASSWORD=dev-ftp-pass](#dev_ftp_passworddev-ftp-pass)
* [PROD_FTP_PASSWORD=prod-ftp-pass](#prod_ftp_passwordprod-ftp-pass)
* [DEV_DB_PASSWORD=dev-db-pass](#dev_db_passworddev-db-pass)
* [PROD_DB_PASSWORD=prod-db-pass](#prod_db_passwordprod-db-pass)
* [1. Generate key (one time per machine)](#1-generate-key-one-time-per-machine)
* [2. Copy to server (will ask for root password)](#2-copy-to-server-will-ask-for-root-password)
* [3. Verify](#3-verify)
* [Provision all environments (passwords from .env)](#provision-all-environments-passwords-from-env)
* [Provision only dev](#provision-only-dev)
* [Provision only prod backend](#provision-only-prod-backend)
* [Provision only frontend (all environments)](#provision-only-frontend-all-environments)
* [Skip DNS and CI/CD (applies to all plans)](#skip-dns-and-cicd-applies-to-all-plans)
* [Pass passwords inline (overrides .env)](#pass-passwords-inline-overrides-env)
* [Deploy to Coolify](#deploy-to-coolify)
* [edit .env.prod, then:](#edit-envprod-then)
* [declare aurora.yaml, create the age key and .sops.yaml, write backend/.env.prod](#declare-aurorayaml-create-the-age-key-and-sopsyaml-write-backendenvprod)
<!-- tocstop -->

# Usage

<!-- usage -->
```sh-session
$ npm install -g @aurorajs.dev/catalyst-cli
$ catalyst COMMAND
running command...
$ catalyst (--version)
@aurorajs.dev/catalyst-cli/2.0.0 darwin-arm64 node-v24.16.0
$ catalyst --help [COMMAND]
USAGE
  $ catalyst COMMAND
...
```
<!-- usagestop -->

# Commands

<!-- commands -->
# Command Topics

* [`catalyst add`](docs/add.md) - Add an Aurora package to an existing project.
* [`catalyst ai`](docs/ai.md) - AI provider configuration sync (CLAUDE.md, AGENTS.md, skills symlinks)
* [`catalyst autocomplete`](docs/autocomplete.md) - Display autocomplete installation instructions.
* [`catalyst deploy`](docs/deploy.md) - Deploy Aurora projects
* [`catalyst env`](docs/env.md) - Encrypt/decrypt environment files with SOPS
* [`catalyst generate`](docs/generate.md) - Generate a module's source code from its YAML definition.
* [`catalyst help`](docs/help.md) - Display help for catalyst.
* [`catalyst keys`](docs/keys.md) - Generate RSA private key and public key (defaults to ./backend/.keys)
* [`catalyst new`](docs/new.md) - Create a new Aurora monorepo project.
* [`catalyst origin`](docs/origin.md) - Manage `.origin` files emitted by `catalyst generate`
* [`catalyst pipeline`](docs/pipeline.md) - Generate a deploy workflow and its supporting files from templates (interactive).
* [`catalyst plugins`](docs/plugins.md) - List installed plugins.
* [`catalyst provision`](docs/provision.md) - Provision Aurora project infrastructure (DNS + Hosting + CI/CD)
* [`catalyst sheets`](docs/sheets.md) - Bidirectional sync between Aurora YAML schemas and Google Sheets

<!-- commandsstop -->

# Sheets (Google Sheets Sync)

Bidirectional sync between Aurora YAML schemas and Google Sheets. Each bounded context maps to a spreadsheet where module schemas can be collaboratively edited.

## Prerequisites

### 1. Google Service Account

Create a service account in Google Cloud Console with Google Sheets API enabled, then base64-encode the JSON key:

```bash
base64 -i service-account.json
```

Add it to your `.env`:

```env
GOOGLE_SERVICE_ACCOUNT=eyJ0eXBlIjoic2VydmljZV9hY2NvdW50Ii...
```

Share each spreadsheet with the service account email (with Editor access).

### 2. Config

Add a `sheets` section to `aurora.yaml`:

```yaml
sheets:
  bounded_contexts:
    iam:
      spreadsheet_id: 'YOUR_SPREADSHEET_ID'
      description: 'Identity and Access Management'
    common:
      spreadsheet_id: 'YOUR_SPREADSHEET_ID'
      description: 'Common module schemas'
```

YAML schemas are expected in `./cliter/{bounded_context}/*.aurora.yaml`.

## Usage

```bash
# List configured bounded contexts
catalyst sheets list

# Validate connection to a spreadsheet
catalyst sheets validate --bc iam

# Push YAML schemas to Google Sheets
catalyst sheets push --bc iam
catalyst sheets push --all
catalyst sheets push --all --dry-run

# Pull from Google Sheets to YAML files
catalyst sheets pull --bc iam
catalyst sheets pull --all
catalyst sheets pull --all --no-backup

# Show differences between YAML and Sheets
catalyst sheets diff --bc iam
catalyst sheets diff --all --summary
```

Without `--bc` or `--all`, commands prompt interactively for the bounded context.

# Deploy

Trigger CI/CD pipelines by pushing source branches to `environments/{env}`. The GitHub Actions workflow is configured to run on `push` to `environments/**`.

Each environment in `aurora.yaml` has an optional `source` field (defaults to `main`) that specifies which branch to push:

```yaml
environments:
  dev:
    source: main # pushes main → environments/dev
  prod:
    source: qa # promotes qa → environments/prod
```

## Usage

```bash
# Deploy all environments
catalyst deploy

# Deploy only dev
catalyst deploy --env dev

# Dry run — show what would be pushed without executing
catalyst deploy --dry-run

# Custom config path
catalyst deploy --env prod -c ../aurora.yaml
```

Internally, the command runs `git push origin {source}:environments/{env}` for each resolved environment.

# Provision Setup

## Prerequisites

### 1. Environment variables

Create a `.env` file in your project root (next to `aurora.yaml`):

```env
IONOS_API_KEY=prefix.secret
PLESK_API_KEY=your-plesk-api-key
PLESK_HOST=plesk.yourserver.com
PLESK_SSH_KEY=~/.ssh/plesk.yourserver.com
PLESK_SSH_USER=root

# Global passwords (used as fallback for all environments)
FTP_PASSWORD=your-ftp-password
DB_PASSWORD=your-db-password

# Per-environment passwords (take priority over global)
# DEV_FTP_PASSWORD=dev-ftp-pass
# PROD_FTP_PASSWORD=prod-ftp-pass
# DEV_DB_PASSWORD=dev-db-pass
# PROD_DB_PASSWORD=prod-db-pass
```

### 2. SSH access to Plesk server

The deploy key installation on the Plesk server requires SSH access. If SSH is not available, the CLI will show a warning with the public key to install manually — it does not block the deployment.

To set up SSH access, generate a key named after the server and copy it:

```bash
# 1. Generate key (one time per machine)
ssh-keygen -t ed25519 -C "aurora-cli@PLESK_HOST" -f ~/.ssh/PLESK_HOST -N ""

# 2. Copy to server (will ask for root password)
ssh-copy-id -i ~/.ssh/PLESK_HOST.pub root@PLESK_HOST

# 3. Verify
ssh -i ~/.ssh/PLESK_HOST root@PLESK_HOST "echo OK"
```

Replace `PLESK_HOST` with your actual server hostname (e.g., `s14.beopen.cloud`).

Then add the key path to your `.env`:

```env
PLESK_SSH_KEY=~/.ssh/PLESK_HOST
```

### 3. Project config

Copy `aurora.example.yaml` to `aurora.yaml` in your project and fill in your values.

## Usage

```bash
# Provision all environments (passwords from .env)
catalyst provision

# Provision only dev
catalyst provision --env dev

# Provision only prod backend
catalyst provision --env prod --target back

# Provision only frontend (all environments)
catalyst provision --target front

# Skip DNS and CI/CD (applies to all plans)
catalyst provision --skip-dns --skip-cicd

# Pass passwords inline (overrides .env)
catalyst provision --ftp-password s3cret --db-password dbpass
```

GitHub secrets and variables are prefixed with `ENV_TARGET_` (e.g., `DEV_BACK_SSH_PRIVATE_KEY`, `PROD_FRONT_SERVER_HOST`).

# Deploy to Coolify

This guide takes a project from `catalyst new` and `catalyst add identity` to a frontend and a backend running on a Coolify server that `catalyst provision` prepares. It uses the `coolify` provider; the Plesk flow is described in "Provision Setup" above.

**CLI version.** The guide needs the release of the CLI that includes the `catalyst provision` application layer for the `coolify` provider. `catalyst --version` prints the installed release; the install line in "Usage" above installs the latest published one.

What `provision` leaves on the server, per environment: a Coolify project and environment, PostgreSQL (if `back.database` is declared), Redis (if `back.redis: true`), the two applications (backend on port 3000, frontend on port 80), their variables, a persistent volume for uploads, and the deploy trigger. Your GitHub Actions workflow builds the images and starts each deployment; nothing else deploys.

## Prerequisites

- **A server**: Ubuntu 22.04, 24.04 or 26.04 LTS with at least 2 CPU, 2 GB RAM and 10 GB free disk, reachable over SSH with a key. `provision` hardens it, installs Docker and Coolify at the pinned version, and keeps the Coolify dashboard closed (see `ansible/README.md`).
- **A GitHub repository** for the project, holding the `project.repo` you declare. The workflow pushes the images to `ghcr.io/<owner>/<repo>/{backend,frontend}` (lowercased).
- **On the laptop**: `gh` (logged in: `gh auth login`), `sops`, `age`, and the OpenSSH client.
- **A registry token**: a *classic* personal access token with `read:packages`, exported as `CATALYST_GHCR_TOKEN`. Fine-grained tokens are not accepted by GHCR. The server keeps ONE `ghcr.io` login for every project on it, so a later project's `provision` with its own token replaces it: projects that share a server need a token that can read the packages of all of them. The server logs in to `ghcr.io` with it so Coolify can pull the private images. GHCR ignores the username: the CLI passes the owner of `project.repo`, and any value works with the token.
- **Domains (optional)**: see "Domains and DNS" below.
- **An age key and `.sops.yaml`.** The scaffold ships neither. The runtime variables of the backend live encrypted in the repository and are decrypted on your laptop by `provision`:

  ```bash
  mkdir -p backend/.keys
  age-keygen -o backend/.keys/age.txt      # prints the public key (age1...)
  ```

  Create `backend/.sops.yaml` with that public key as the recipient:

  ```yaml
  creation_rules:
    - age: age1xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  ```

  `backend/.keys/` is gitignored. Keep a copy of the private key outside the repository: without it nobody can decrypt the file.

## Known limit: SSH must reach the server from GitHub

The workflow connects to the server over SSH from a GitHub-hosted runner, so the server's SSH port must be reachable from the internet. Restricting SSH to a VPN or to fixed addresses at the provider breaks deployments. The key it uses can only start a deployment (see "The deploy trigger").

## `aurora.yaml`

Every key the Coolify provider reads, in one file:

```yaml
project:
  name: my-project               # name of the Coolify project; matches ^[a-z][a-z0-9-]*$
  repo: my-org/my-project         # GitHub repository: images and deploy secrets

deployment:
  provider: coolify
  dns:                            # optional: without it the CLI never touches DNS
    provider: ionos
  host:
    automatic_reboot: "04:00"     # HH:MM server time, or false
    docker_address_pool: 172.30.0.0/16
  coolify:
    version: "4.4.6"              # exact version, never "latest"
    admin:
      username: admin
      email: ops@my-domain.com

server:
  host: 203.0.113.10              # also where GitHub connects; an IPv4 address with dns.provider
  ssh:
    user: root
    private_key: ~/.ssh/project.pem   # an OpenSSH key
    port: 22                      # optional, default 22

environments:                     # names match ^[a-z][a-z0-9-]*$
  prod:
    source: main                  # branch pushed to environments/prod by `catalyst deploy`
    back:                         # back and front are both required
      domain: api.my-domain.com   # optional: absent = Coolify generates a domain
      dns_zone: my-domain.com     # only with deployment.dns.provider, one per domain
      dir: backend                # optional, default "backend"
      dot_env_enc: .env.prod.enc  # optional, default .env.<env>.enc, relative to dir
      database: { type: postgresql, name: prod_db, user: prod_user }   # absent = no database
      redis: true                 # optional, absent = no Redis
    front:
      domain: app.my-domain.com
      dns_zone: my-domain.com
      env_configuration: prod     # Angular configuration, default = the environment name
```

A resource is created only when its declaration exists: the CLI never reads the installed packages or the git remote to decide. `back.database.type` must be `postgresql`. A `dns_zone` without `deployment.dns.provider` is an error. Every problem is reported in one message before any remote action. Each environment may override `server:`; environments that share a host and port share one server.

## Environment variables the CLI reads

| Variable | Needed when |
| --- | --- |
| `CATALYST_GHCR_TOKEN` | The server has no `ghcr.io` credential yet (always on a fresh server) |
| `SOPS_AGE_KEY_FILE` | Your age key is not at `<back.dir>/.keys/age.txt` |
| `IONOS_API_KEY` | `deployment.dns.provider: ionos` is declared and at least one `domain` is (read only then: case 1) |
| `CATALYST_SUDO_PASSWORD` | The SSH user is not root and its sudo asks for a password |
| `CATALYST_COOLIFY_ADMIN_PASSWORD` | The Coolify admin account does not exist yet |

They are never written to `aurora.yaml`, a file or a log. `gh` must be authenticated; its token is `gh`'s own.

## The encrypted file

`provision` decrypts `<back.dir>/<dot_env_enc>` in memory and stores its variables as the backend's Coolify variables, together with the ones it derives: `OAUTH_PRIVATE_KEY`/`OAUTH_PUBLIC_KEY` (read from, or generated into, `<back.dir>/oauth-{private,public}.key`), `DATABASE_HOST/PORT/USER/PASSWORD/SCHEMA` when `back.database` is declared, and `REDIS_HOST/PORT/PASSWORD` when `back.redis: true`. The application holds exactly that union: a variable added by hand in the Coolify dashboard is removed on the next run.

Declaring a variable the CLI derives for that environment in the file is an error naming the key and the file. Without `back.database`, `DATABASE_*` are yours (an external database).

Put these in `backend/.env.prod` and encrypt it (from `backend/`):

```bash
cd backend
# edit .env.prod, then:
catalyst env encrypt --env prod --config ../aurora.yaml   # writes .env.prod.enc; commit it, never .env.prod
```

| Variable | Value |
| --- | --- |
| `APP_CORS_ORIGIN` | The frontend's public URL, e.g. `https://app.my-domain.com`. In case 3 it is `http://`, see "Domains and DNS" |
| `TRUST_PROXY` | `1` (Traefik is one hop) |
| `DATABASE_MIGRATE_ON_BOOT` | `true` (migrations run at boot) |
| `NODE_ENV` | `production` |
| `MAILER_ENABLED` and the other `MAILER_*` settings | `identity` does not boot without a working mailer (`MAILER_SECURE=true` for port 465). For a test, see "A mailer for testing" |
| `OAUTH_STRATEGY` | `local-provider` for a project with `identity`. Accepted values: `none`, `aurora-hub`, `local-provider`; any other value stops the boot. Unset or empty means `none`, which refuses every sign-in (`token issuance disabled while OAUTH_STRATEGY=none`) |
| `OAUTH_SESSION_COOKIE_SECURE` | `true` in cases 1 and 2 (HTTPS), so the session cookie carries the `Secure` attribute. It defaults to `false`, and then the cookie has no `Secure` attribute even over HTTPS. Case 3 serves HTTP only: leave it `false` there, because a browser drops a `Secure` cookie received over plain HTTP and nobody could sign in. (`OAUTH_SESSION_COOKIE_SAME_SITE=none` forces `Secure` whatever this says, so do not use it in case 3.) |
| `BOOTSTRAP_SEED` | `true` for the first deployment. In production the bootstrap seeders (OAuth application, Administrator role, admin account and user) run only with this value |
| `BOOTSTRAP_ADMIN_EMAIL` | The first user's email (the login) |
| `BOOTSTRAP_ADMIN_PASSWORD` | The first user's password. A secret: it lives only in the encrypted file. When unset the seeder uses the default `admin1234`, a value that is public, so always set it |
| `LOGGER_ERROR_LOG_PATH`, `LOGGER_CONSOLE_LOG_PATH` | Under the image's log directory: `/app/backend/logs/error.log` and `/app/backend/logs/console.log`. The backend does not boot without them |
| `APP_TIMEZONE`, `TZ` | Your time zone |

**The first user.** The seeder creates the admin only on a system with no accounts, and only when `BOOTSTRAP_SEED=true` (outside production it runs without the variable). On later boots it creates nothing and never changes the password; it only completes the Administrator role's permissions. A system that already has accounts but no bootstrap admin does not get one back. After the first deployment `BOOTSTRAP_SEED` can be removed from the encrypted file. The email and password are read when the process starts, so set both before the first deploy: they cannot be changed from the variables afterwards, so change the password through the application.

### A mailer for testing

For a throwaway deployment, run a mail sink on the server, on the `coolify` Docker network, so that the backend reaches it by name:

```bash
docker run -d --name mailpit --restart unless-stopped --network coolify axllent/mailpit
```

Then set in `backend/.env.prod`:

```
MAILER_ENABLED=true
MAILER_HOST=mailpit
MAILER_PORT=1025
MAILER_SECURE=false
MAILER_IGNORE_TLS=true
```

Mailpit accepts every message and delivers none. It is for testing only: use a real SMTP service in any environment whose users must receive mail.

## The frontend's backend URL

`environment.api` in the frontend's environment file for the configuration of the environment (`frontend/src/environments/environment.prod.ts` for `prod`) is an object with two absolute URLs, fixed at build time (the workflow never computes them):

```ts
api: {
  graphql: 'https://api.my-domain.com/graphql',   // the backend's public URL + /graphql
  rest: 'https://api.my-domain.com/api',          // the backend's public URL + /api
},
```

## Domains and DNS

The three cases are decided by what you declare:

1. **`domain` and `deployment.dns.provider: ionos`.** `provision` upserts an `A` record `<domain>` → `server.host` in `dns_zone`, before it sets the domain on the application, so Traefik can obtain the Let's Encrypt certificate. Requires `IONOS_API_KEY`.
2. **`domain`, no DNS provider.** You create the DNS records yourself; the CLI sets the domain on the application.
3. **No `domain`.** Coolify generates the public domain: `http://<application uuid>.<server public IPv4>.sslip.io`. It is stable across `provision` runs and redeployments, and it is served over **plain HTTP only**: Coolify defines no HTTPS router and no Let's Encrypt certificate for it, so `https://` on that host serves Traefik's untrusted default certificate. Case 3 therefore suits a test or an internal tool; HTTPS needs a declared domain (case 1 or 2). The URLs exist only after the first `provision`: follow "Case 3: the URLs come second" below.

In cases 1 and 2 write `https://<back.domain>` and `https://<front.domain>` in `environment.api` (with `/graphql` and `/api`) and in `APP_CORS_ORIGIN` before the first deploy. In case 3 write the `http://` URLs that `provision` prints.

## Commands, in order

```bash
catalyst new my-project && cd my-project && catalyst add identity   # once
git init -b main               # `catalyst new` creates no repository
pnpm db:generate --name init   # the backend's first migration, which the add identity banner requires
# declare aurora.yaml, create the age key and .sops.yaml, write backend/.env.prod
catalyst pipeline          # GitHub is the only CI platform, so it asks only for the hosting platform: choose coolify (Dockerfiles + the workflow)
(cd backend && catalyst env encrypt --env prod --config ../aurora.yaml)
git add -A && git commit -m "ci: add the Coolify pipeline"
git remote add origin git@github.com:my-org/my-project.git   # the repository declared in project.repo
git push -u origin main
export CATALYST_GHCR_TOKEN=ghp_...
catalyst provision --env prod
catalyst deploy --env prod  # pushes <source> to environments/prod; the workflow does the rest
```

### Case 3: the URLs come second

With a declared domain (cases 1 and 2) the commands above are the whole flow. With no `domain` the public URLs exist only after the applications do, so `provision` runs twice and the second run sits before the deploy:

1. `catalyst provision --env prod`, which prints each application's public URL;
2. write the backend URL into `environment.api` (`/graphql` and `/api` appended) and the frontend URL into `APP_CORS_ORIGIN` in `backend/.env.prod`, both `http://`;
3. `catalyst env encrypt`, then commit and push;
4. `catalyst provision --env prod` again, which applies the variable (`variable APP_CORS_ORIGIN updated`);
5. `catalyst deploy --env prod`.

`provision` is idempotent: run it again after any change to `aurora.yaml` or the encrypted file. A second run against an unchanged state reports zero changes. A change to an application that was already deployed (a variable, or a field such as its domain) is reported with a line that names the application (`<env>-backend`, `<env>-frontend`): it applies at that application's next deployment, which is a push to `environments/<env>` that changes its folder (`backend/` or `frontend/`) or a redeploy from the Coolify dashboard. `provision` never deploys, and `catalyst deploy` alone does not redeploy an application when nothing changed in its folder. `catalyst provision audit` compares the server with the declarations without changing anything.

## The deploy trigger

`provision` creates a `catalyst-deploy` account on the server. Its only entry per project and environment (the deploy identity `<project>.<env>`, so two projects on one server never overwrite each other) is a restricted key (`restrict,command=…`): any connection runs one forced command that accepts exactly `backend` or `frontend`, starts the Coolify deployment of that application and waits for its result. It has no shell, no forwarding, no sudo and no Docker access. The Coolify token it uses lives on the server (`0400`), never in GitHub. Provisioning a project leaves the entries, files and tokens of the other projects on that server untouched. An entry of the earlier environment-only format belongs to no project: the next `provision` removes it (the audit reports it until then), and the project that held it must run `provision` again to get a new key, since its old one stops logging in.

GitHub holds, per environment `<ENV>` (upper case, `-` as `_`): the secret `<ENV>_DEPLOY_SSH_KEY`, and the variables `<ENV>_DEPLOY_SSH_HOST`, `<ENV>_DEPLOY_SSH_PORT`, `<ENV>_DEPLOY_SSH_KNOWN_HOSTS` (the server's host keys, read over the connection `provision` already trusts), `<ENV>_DEPLOY_SSH_KEY_FINGERPRINT` and `<ENV>_FRONT_ENV_CONFIGURATION`. The workflow checks the host key strictly (`StrictHostKeyChecking=yes`).

**Rotating the deploy key**: delete the GitHub secret `<ENV>_DEPLOY_SSH_KEY` and run `catalyst provision`. A new key pair is generated in memory, the server's entry is replaced (the old key stops working at once) and the new private half is written to GitHub.

## Security notes

- The decrypted variables exist only in the memory of the CLI and, encrypted, in Coolify's database. Coolify also writes them **in clear to `/data/coolify/applications/<uuid>/.env`** at each deployment (readable by root and Coolify only), and `docker inspect` shows them.
- The OAuth key contents reach the container as variables; the image's entrypoint writes them to `0600` files and removes them from the environment before the backend starts, so the backend process never holds them.
- The age key and the OAuth key files stay on your laptop (gitignored).
- Nothing secret is placed in an argument list, a log or an error message: values travel on standard input.
