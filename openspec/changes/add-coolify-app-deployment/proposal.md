## Why

Delivery 1 (`cli-server-provisioning`) leaves every server hardened with Coolify running, but nothing runs on it yet: an application created with `catalyst new` still has no way to reach that server. This change delivers the application layer: the CLI creates the Coolify resources, and the developer's GitHub Actions workflow builds and ships the images. It is delivery 2 of 3 for task T-160 (subtask T-160.2). Delivery 3 (T-160.3) covers backups.

## What Changes

- **`catalyst provision` (provider `coolify`) also creates the application layer**, right after the server layer and in the same run, for each selected environment:
  - a Coolify project named after `project.name`, with one Coolify environment per `aurora.yaml` environment;
  - a PostgreSQL database when `back.database` is declared (`type: postgresql`);
  - a Redis database only when the environment declares `back.redis: true`;
  - a backend application and a frontend application of type "docker image". They pull `ghcr.io/<project.repo>/backend` and `…/frontend` (lowercase), have a health check, and restart by themselves after a server reboot. Each one is served through Coolify's proxy at its *public URL*:
    - with a declared `domain`, the URL is `https://<domain>`, with a Let's Encrypt certificate;
    - without one, the URL is the domain Coolify generates (sslip.io). Its API field, shape and certificate are unmeasured (design M8);
  - the DNS A record of each declared `domain`, pointing to the server host, only when `deployment.dns.provider: ionos` is declared. The record goes through the existing `DnsPort`/`IonosDnsAdapter`. Without that declaration the CLI never touches DNS, and the developer owns the records;
  - a persistent volume for the backend's uploaded files (`public/`, `private/`);
  - the backend's runtime configuration, decrypted from `backend/.env.<env>.enc` on the developer's laptop and stored in Coolify. Coolify encrypts the values in its database, and also writes them in clear to a root-only file on the server at each deploy. The values derived from the resources (`DATABASE_*`, `REDIS_*`) are set by the CLI. A key that the CLI sets and the encrypted file also declares is an error;
  - the deploy trigger. A Coolify token that can only deploy is stored on the server and never leaves it. A per-environment SSH deploy key goes to GitHub as a secret, together with the server's host key and the other variables the workflow reads;
  - the registry credential the server uses to pull the private images.
  A second run with the same declarations changes nothing.
- **The server layer gains two items** (modified `cli-server-provisioning`):
  - Coolify's API is enabled;
  - a deploy account exists. It has no password, no sudo and no Docker access, and its `authorized_keys` hold exactly one entry per environment of the server. Each entry is restricted to a forced command that deploys that environment, so the key cannot open a shell, forward ports or run another command.
  Every run reaches the API through a short-lived token, which the run creates over SSH and revokes before it exits, failures included. No long-lived administrative token exists anywhere.
- **`catalyst pipeline` gains the `github/coolify` template set**. It writes `.github/workflows/deploy.yml`, `backend/Dockerfile`, `frontend/Dockerfile` and their `Dockerfile.dockerignore`. After that first copy, the developer owns the files, as with the Plesk workflow. The command now copies a template folder instead of one file. It reads the templates from the installed package: today it reads `src/templates/pipeline`, which `package.json#files` does not ship, so an npm-installed CLI cannot run it.
- **The workflow** builds both images on GitHub Actions and pushes them to GHCR, tagged with the commit sha and with the environment name. As its last step it runs `ssh catalyst-deploy@<server> backend|frontend` with the deploy key and strict host-key checking. On the server, the forced command calls Coolify's deploy endpoint on `localhost:8000` and waits for the result, and the job fails when the deployment fails. Port 8000 stays closed, and the dashboard stays private behind the SSH tunnel that `provision` already prints (owner decision on Q1, option b). Coolify only pulls and runs. CI never receives a runtime secret or a Coolify token.
- **The backend container starts with PM2** (`pm2-runtime start dist/src/main.js`).
- **Secrets never travel in clear text through argv or logs.** This includes the existing GitHub adapter: it currently passes secret values to `gh` as an argument (`adapters/github-cicd.adapter.ts:16-18`). After this change it writes them to `gh`'s standard input. The Plesk path keeps the same operations and output.
- **A deployment guide** in `packages/cli/README.md` takes a `catalyst new` + `catalyst add identity` application to a running deployment. It is the documentation that acceptance criterion 5 is measured against.
- **The server layer accepts Ubuntu 26.04 LTS** (`resolute`), besides 22.04 and 24.04, once every link of measurement M9 passes. The owner's public test server runs 26.04 (amd64).
- `catalyst deploy` is unchanged. It still pushes `<source>:environments/<env>`, and that push starts the workflow.

### Acceptance criteria and their wording

The work is measured against the five acceptance criteria of T-160.2. The owner decided (D5) that Redis exists only when the YAML declares it. The orchestrator will therefore change criterion 1 on the board to "Frontend, backend, PostgreSQL y, si el YAML lo declara, Redis corren en Coolify…". This change does not edit the board.

### Superseded from delivery 1's follow-up list

Delivery 1 planned "two Dockerfile applications with a base directory" and "the Dockerfiles in the `catalyst new` template". Owner decisions D1 and D3 replace both. The applications are of type docker image, built on GitHub Actions. The Dockerfiles come from `catalyst pipeline`, not from the scaffold. Since `cli-template-drift-check.yml` regenerates the scaffold from the monorepo, a Dockerfile placed there would be overwritten.

### Non-goals

- An audit of the application layer. No acceptance criterion asks for one and no incident needs it (YAGNI). `catalyst provision audit` keeps auditing the server layer, which now includes the enabled API.
- DNS providers other than IONOS. They are added when a project needs one: another `DnsPort` adapter plus one accepted value.
- Changes to the Plesk path's DNS wiring, which stays hard-wired to IONOS.
- Restarting an application when its configuration changes. New values apply at the next deploy, and the run says so.
- Backend acceptance tests in CI. They need a database and runtime secrets, and CI never sees runtime secrets (D4). The workflow runs the unit tests.
- MySQL, other registries, other CI providers, and backups (delivery 3).
- A Coolify instance domain. The dashboard and API stay private (Q1, option b).

### Known limit

GitHub-hosted runners reach the server over its declared SSH port from GitHub's address ranges. If a developer restricts SSH at the provider, for example to a VPN, the runners cannot reach the server and every deployment fails at the `ssh` step. The CLI does not rely on the provider's network layer (T-160.1 decision), so it neither detects nor works around this. The guide states it.

## Capabilities

### New Capabilities
- `cli-app-deployment`: the application-layer declarations in `aurora.yaml` (optional domains and DNS provider included), the DNS records for declared domains, the Coolify resources that `catalyst provision` creates, runtime configuration from SOPS, the per-run API credential and the deploy trigger, the registry pull credential, the `github/coolify` template set copied by `catalyst pipeline`, the image build and deploy workflow, the PM2-started backend, and the deployment guide.

### Modified Capabilities
- `cli-server-provisioning`: the server layer also holds Coolify's API enabled and the restricted deploy account, and `provision audit` reports drift on both.

## Architectural artifacts

Each item below changes the shape of `packages/cli`. Each item records the owner consent. None exists yet. Where an existing artifact is extended instead, the item says so.

### A1. The `github/coolify` pipeline template set, and `catalyst pipeline` copying a folder
1. **Reason**: D1 and D3 move the image build to GitHub Actions and put the Dockerfiles in the developer's repository. `commands/pipeline/index.ts:44-57` copies exactly one file, `<from>/<to>/deploy.yml`, to `.github/workflows/deploy.yml`. It cannot deliver the four other files. It also resolves the templates at `<package>/src/templates/pipeline` (`index.ts:13-21`), and `package.json#files` (`./ansible`, `./bin`, `./dist`, `./oclif.manifest.json`) does not ship that path. Measured with `npm pack --dry-run --ignore-scripts`: 0 files under `src/`. Acceptance criterion 5 ("following only the documentation") cannot pass while the command fails on an installed CLI.
2. **Conflicts checked**:
   - The Plesk template (`github/plesk/deploy.yml`) has the same nature: plain files copied once, then owned by the developer. Extending it was rejected, because Plesk and Coolify share no step: rsync and Passenger versus images and a deploy call.
   - Codegen `.eta` templates under `templates/codegen` are regenerated on every `catalyst generate`. Developer-owned deployment files must not be. No value has to be computed from the YAML either: the workflow derives the environment from the branch name, as the Plesk workflow does.
   - The scaffold mirror (`templates/{backend,frontend,monorepo}`) is regenerated by `scripts/packager` and guarded by the drift check, so a Dockerfile there would be overwritten.
   - The decision: extend the existing pipeline template tree with one more set. Inside every set, files are laid out as they land in the project (`github/plesk/.github/workflows/deploy.yml`, `github/coolify/backend/Dockerfile`, …). One copy rule then serves every set: the destination is the file's path inside the set.
3. **Impact**: `catalyst pipeline` copies every file of the chosen set. It refuses to overwrite any existing file without `--force`, and names each one. It reads from `dist/templates/pipeline`, which `build` already produces with `shx cp -r src/templates dist/`. Every future hosting target is one more folder. The cost of maintaining it: base images and the PM2 version are pinned inside the Dockerfiles, and the CLI maintains them for new copies only.
4. **Documentation**: `packages/cli/src/templates/pipeline/README.md` covers what a set is, the layout rule, what belongs in a set (developer-owned deployment files) and what does not (codegen, scaffold, secrets). The README sits beside the sets and outside them, so `catalyst pipeline` never copies it. A pointer goes in `.claude/skills/catalyst-cli/SKILL.md` (the `catalyst pipeline` line), and the deployment guide is in `packages/cli/README.md`.
5. **Consent: GIVEN (owner, 2026-10-16).**

### A2. New `aurora.yaml` keys for the application layer
1. **Reason**:
   - **Redis.** D5 forbids inferring Redis from installed packages, so a declaration must exist. Today no key declares Redis (`domain/config.ts:6-17`).
   - **DNS.** The owner decided that a domain and DNS are optional for Coolify, and that IONOS is the only DNS provider for now. Today the DNS provider is implicit: the Plesk path always uses IONOS (`factories/adapter.factory.ts:16-26`, `domain/credentials.ts:13`). Golden rule 1 requires the Coolify path to declare it.
2. **Conflicts checked**:
   - `back.domain`/`front.domain` already declare the domains and are reused. Under `coolify` they become optional; without a `domain`, Coolify generates one.
   - `dns_zone` already exists per target (`RawTargetConfig`). Under `coolify` it is required on every target with a `domain` when `deployment.dns.provider` is declared. It is a validation error when declared without a provider, raised before any credential is read: `environments.prod.back.dns_zone is declared, but deployment.dns.provider is not. Declare deployment.dns.provider, or remove dns_zone.` Ignoring it would hide the developer's mistake until the domain fails to resolve and Let's Encrypt fails (golden rule 2: fix where it is born, no silent net).
   - `dns_record_type`/`dns_value` stay Plesk-only. The Coolify path writes an A record to `server.host`, as the owner decided, so with a DNS provider declared `server.host` must be an IPv4 address.
   - The new key is `deployment.dns.provider`, not `server.dns` or a per-target key. Like `deployment.provider` (brainstorm D4), it is a project property, and one adapter is resolved per run. The accepted value is `ionos`. Any other value stops the command before any credential is read.
   - `DnsPort` and `IonosDnsAdapter` are reused unchanged: `upsertRecord` is already idempotent (`ports/dns.port.ts:10-27`).
   - `back.database.{type,name,user}` already declares PostgreSQL and is reused. The Coolify provider accepts only `postgresql` (YAGNI on MySQL).
   - `back.dir`/`back.dot_env_enc` already locate the encrypted file (`plan-builder.ts:90-109`) and are reused.
   - `front.env_configuration` already names the Angular configuration and is reused as the workflow's build configuration.
   - `project.repo` already declares the GitHub repository. The CLI uses it for the GitHub secrets, and this change also derives the GHCR image names from it. That is a deterministic use of a declared value, not an inference: the git remote is never read. A new registry key was rejected under YAGNI, because D1 fixes GHCR.
   - `deployment.coolify` is project-level, and delivery 1 reserved it for application keys. Redis, however, varies per environment, so its key lives beside the backend it serves: `environments.<env>.back.redis: true`. Absent means no Redis.
   - The deploy trigger needs no key: the server is `server.host` and `server.ssh.port` (already declared), and the deploy account name is a CLI constant.
3. **Impact**: `config.ts`, `deployment-resolver.ts`, `aurora.example.yaml`, and the Coolify composition root, which wires `IonosDnsAdapter` (and requires `IONOS_API_KEY`) only when `deployment.dns.provider: ionos` is declared. No breaking change: the keys are optional, and their absence means "not built". Environment names gain a validation (`^[a-z][a-z0-9-]*$`), because they now reach the forced command and server file names. Removing a key later means the resource is no longer created. Resources that already exist are not deleted, because the CLI never deletes Coolify resources.
4. **Documentation**: `aurora.example.yaml` (commented Coolify block), the guide in `packages/cli/README.md`, and the "Provision Module" section of `packages/cli/CLAUDE.md`.
5. **Consent: GIVEN (owner, 2026-10-16).**

### A3. `ApplicationPort` (intent `ensureApplications`) and its Coolify adapter
1. **Reason**: no port expresses the application layer. `HostingPort` is Plesk-shaped (subscriptions, proxy mode, nginx directives). `PlatformPort` brings a *server* to its declared state and audits it (`ports/platform.port.ts:42-45`). The application layer is declared per *environment* and has no audit in this change.
2. **Conflicts checked**:
   - **`HostingPort`**: its methods (subscriptions, proxy mode, nginx directives) have no Coolify meaning, so an adapter would implement them as no-ops.
   - **`PlatformPort` with a third method**: possible, because the same Coolify instance serves both layers. It was rejected because the target types differ (a server versus an environment of a server), and because `auditPlatform` would have no application-layer counterpart. That would break the port's ensure/audit symmetry.
   - **`RemoteShellPort`**: reused unchanged as the transport. The adapter calls Coolify's REST API on `localhost:8000` with `curl` on the server, and the request (token and body) travels on the standard input. Port 8000 stays closed, and no new HTTP transport port or tunnel is needed.
   - **`CiCdPort`**: reused, with its GitHub adapter fixed to deliver secret values on standard input. It receives the private deploy key (a secret) and the server's host key line (a variable), never a Coolify token.
   - **`SshPort` / `SshKeygenAdapter`**: not reused for the deploy key. It writes the private key to a temporary directory (`adapters/ssh-keygen.adapter.ts:11-24`), and this change writes no secret file. The deploy key is generated in memory (design decision 5).
   - **`domain/sops.ts`**: extended with a decrypt-to-memory runner. `executeSops` writes the clear file to disk (`--output`, `sops.ts:60-69`), and this change must not leave one.
   - **The "secrets go to the adapter constructor" rule** (`platform.port.ts:33-35`) is kept. The decrypted values, the OAuth key pair and the registry credential are handed to the adapter when the composition root builds it. The Coolify deploy token is born on the server and written there without crossing the SSH channel back. A new private deploy key is born in the composition root, before the server layer runs. It goes to the application adapter's constructor, which hands it straight to `CiCdPort`. Its public half goes to the playbook as a non-secret variable. No secret appears in a result.
   - The decision: one new intent-level port, as the brainstorm table (`ensureApplication`, `ensureDatabase`, `ensureRouting`, `registerDeployTrigger`) anticipated. Its single method `ensureApplications` covers those four intents. The service needs no Coolify step order.
3. **Impact**: `createCoolifyAdapters()` also builds the new adapter. `ProvisionService.provision` calls it per environment after `ensurePlatform`. A future Azure or GCP target is one more adapter.
4. **Documentation**: the JSDoc of the port (intent, secret contract), the "Provision Module" section of `packages/cli/CLAUDE.md`, and the guide.
5. **Consent: GIVEN (owner, 2026-10-16).**

### A4. CI deploy trigger over SSH: deploy account, forced command and server-held token
1. **Reason**: under the owner's decision on Q1 (option b), GitHub-hosted runners must start a deployment while port 8000 stays closed. Delivery 1 measured that port 8000 is unreachable from outside, and nothing in the repository lets an outside party run anything on the server except the full-privilege SSH login of `server.ssh.user`. Giving CI that login would hand GitHub root on every server.
2. **Conflicts checked**:
   - **The `ssh` role** (delivery 1): it hardens `sshd` globally (key-only, `PermitRootLogin prohibit-password`, `roles/ssh/tasks/main.yml:10-20`). It has no per-account entries, and putting CI keys there would mix a server-wide policy with an application credential.
   - **The `coolify` role**: it installs and configures Coolify. An account plus a forced command is an SSH-access concern, not a Coolify one.
   - **Root's `authorized_keys`, with a forced command**: rejected. A flaw in the forced command, or a forgotten restriction option, would yield root. The token file would also be readable by every root process anyway.
   - **The Plesk `SshPort`/`installSshKey`**: Plesk-shaped (subscription FTP user), and it writes the private key to a temp file.
   - **The plain `RemoteShellPort`**: the CLI's own channel. It is not a channel for CI.
   - The decision: a new SSH-access mechanism with three parts:
     - a dedicated deploy account `catalyst-deploy`;
     - one restricted `authorized_keys` entry per environment;
     - a deploy script shipped in the existing Ansible bundle (`files/catalyst-deploy`).
     A new role `deploy` in the existing `coolify-server` bundle installs them. The *placement* follows the bundle's established pattern (one tagged role per concern, so `provision audit` covers it for free). The *mechanism* is new: a new credential path into the server and a convention that future targets will follow. That is why it goes through this gate rather than being listed as an extension.
3. **Impact**:
   - The playbook takes the per-environment public keys as variables, and the CLI reads the current ones before the server layer runs.
   - `provision audit` reports a hand-added key, an altered restriction, or a changed script as drift.
   - Every environment on a server adds one key line, one token file and one application file.
   - A shared GitHub runner IP that fail2ban banned would block deployments for the ban time (measured in task 1.8).
   - The SSH port must stay reachable from GitHub (see Known limit).
   - Removing the mechanism means deleting the role and the GitHub secrets; Coolify is untouched.
4. **Documentation**: `packages/cli/ansible/README.md` (the deploy account, what the forced command accepts, rotation, the VPN limit), the JSDoc of the key-pair builder, the guide in `packages/cli/README.md`, and a pointer from `.claude/skills/catalyst-cli/SKILL.md`.
5. **Consent: GIVEN (owner, 2026-10-16).**

### A5. Scaffold dotfiles stored without the dot, and the scaffold check installs the packed CLI
1. **Reason**: `npm pack` of `packages/cli` does not include `src/templates/monorepo/.gitignore`, `src/templates/monorepo/.npmrc`, `src/templates/backend/application/.gitignore` or `src/templates/frontend/application/.gitignore`. They exist in the repository, but `npm pack --dry-run --ignore-scripts` after `pnpm cli:build` lists none of them, because npm always excludes those names. So `catalyst new` from an npm-installed CLI creates a project with no `.gitignore` and no `.npmrc`, and `git add -A` commits `backend/.env`, `.keys/age.txt` and the OAuth key files. `.github/workflows/scaffold-build-check.yml` never saw it: it runs the CLI from `dist` (`node packages/cli/bin/run.js`). An earlier defect of the same class (an undeclared `typescript` import) was also invisible to it.
2. **Conflicts checked**:
   - **`files` in `package.json`**: cannot fix it, because npm excludes the names anyway.
   - **Generating the content in code**: it would duplicate the files outside the mirror, which the packager and the drift check guard.
   - **The scaffold mirror and the drift check**: reused. The mirror stores the four files as `gitignore` and `npmrc`, written by `scripts/packager` through one declared table, and the drift check keeps them fresh.
   - **`scaffold-build-check.yml`**: extended, not replaced. It installs the packed tarball, so the next defect of this class fails there.
   - The decision: one two-entry table on each side (`SCAFFOLD_DOTFILES` in `scripts/packager/lib/scaffold-dotfiles.mjs`, and the restore table of `copyDirRecursive` in `handler-utils.ts`), plus the packed install in the workflow.
3. **Impact**: the mirror changes shape: four files lose their dot. The monorepo's own `.husky/_/` (husky output, hidden until now by the mirror's own `.gitignore`) is excluded in `copyMonorepo()`. Every copy of a scaffold template goes through `copyDirRecursive`, so `catalyst new` and `catalyst add` share the restore. The workflow gains one step (pack and install, about a minute) and one assertion step. A future dotfile npm excludes is one more entry in both tables.
4. **Documentation**: the "Scaffold dotfiles" section of `packages/cli/CLAUDE.md` (the packager has no README of its own), the JSDoc of both tables, and the header of `scaffold-build-check.yml`.
5. **Consent: GIVEN (owner, 2026-10-16).**

### Extensions that are not new artifacts
- The Ansible `coolify` role (delivery 1, A4) gains the task that holds `instance_settings.is_api_enabled = true`. It follows the existing auto-update pattern (`roles/coolify/tasks/main.yml:150-163`), so `provision audit` reports a disabled API as drift without new audit code.
- `GithubCiCdAdapter.setSecrets` passes values on standard input (fix where the defect is born).
- `domain/sops.ts` gains a decrypt-to-memory runner.
- Ubuntu 26.04 is one more value in two existing lists: `SUPPORTED_RELEASES` (`src/deploy/domain/preflight.ts:1`) and `supported_ubuntu_releases` (`ansible/coolify-server/vars/pins.yml:2`). It changes no shape, so it is not a new artifact.

## Business rules affected

None. The change touches only `packages/cli` (the generator/CLI tooling) and its documentation. No bounded context of the catalog (`automation`, `business-partner-portal`, `common`, `dashboard`, `hub`, `iam`, `o-auth`, `northwind`, `production-planning`, `reporting`, `sap-integration`, `tools`) is involved, and no new rule is created.

## Harness rules applicable

- `HR-ARTIFACTS-001` — COMPLY. The `catalyst-cli` skill pointer edit is propagated by regenerating the scaffold mirror with `scripts/packager`, never by hand-editing the mirror.

No other active rule has a `byPath` pattern that matches `packages/cli/**`. `HR-PORTS-001` governs `backend/src/@aurora/**` and `frontend/src/@aurora/**` only.

## Impact

- **Code**: `packages/cli/src/deploy/` (`domain/config.ts`, `domain/deployment-resolver.ts`, `domain/sops.ts`, new domain modules for the desired Coolify state, the runtime configuration, the curl request builder and the token lifecycle, the new `ports/application.port.ts`, the new `adapters/coolify-application.adapter.ts`, `adapters/github-cicd.adapter.ts`, `factories/adapter.factory.ts`, `services/provision.service.ts`), `src/commands/provision/index.ts`, `src/commands/pipeline/index.ts`, `src/templates/pipeline/**`, `ansible/coolify-server/roles/coolify/`, the new `ansible/coolify-server/roles/deploy/` with its script, `domain/playbook-vars.ts`, a new deploy-key builder in the domain, and `aurora.example.yaml`.
- **Supported releases**: the server layer accepts Ubuntu 22.04, 24.04 and 26.04, the last only after M9. The changes are in `preflight.ts`, `vars/pins.yml`, `ansible/README.md`, the guide and their tests.
- **Tests**: new mocha suites under `packages/cli/test/deploy/` and `test/commands/pipeline/`. The existing suites stay green.
- **Runtime dependencies**: on the laptop, `sops` and `gh` (authenticated). On the server, `curl` (already used by Coolify's installer). The project also needs a GitHub repository whose Actions can push to GHCR. A domain is optional. When one is declared, its DNS record comes from IONOS (`IONOS_API_KEY`) if `deployment.dns.provider: ionos` is declared, and from the developer otherwise.
- **Security surface**: secrets (SOPS values, OAuth keys, Coolify tokens, the registry credential), a new CI-held SSH credential with a forced command, a new server account, a public HTTPS endpoint per application, and the Coolify API on localhost. `/security-review` is mandatory before the verification gate.
- **Docs**: `packages/cli/README.md` (deployment guide), `packages/cli/src/templates/pipeline/README.md`, `packages/cli/CLAUDE.md`, `aurora.example.yaml`, `packages/cli/ansible/README.md` (API enabled, deploy account), `packages/cli/notes/2026-06-18-coolify-multitarget-brainstorm.md` (status), and `.claude/skills/catalyst-cli/SKILL.md`, followed by mirror and registry regeneration.
