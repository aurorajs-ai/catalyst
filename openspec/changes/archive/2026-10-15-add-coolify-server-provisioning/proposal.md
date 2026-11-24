## Why

An application created with `catalyst new` has no supported deployment target: the only provisioning flow (`catalyst provision`) drives Plesk + IONOS, and Plesk/Passenger is being retired. Coolify on Ubuntu is the chosen replacement, and the owner decided that the CLI does everything, with no manual Coolify setup. Before any application can be deployed, every server must be brought to the same hardened, Coolify-ready state, and that state must be verifiable later. This change delivers that server layer. It is delivery 1 of 3 for task T-160.

## What Changes

- **`deployment` section in the root `aurora.yaml`**: the project declares `deployment.provider` (`plesk` | `coolify`). For `coolify` it also declares the pinned Coolify version, the Coolify admin username and email, the automatic-reboot policy, and the Docker address pool that the firewall trusts. `server` gains an `ssh` block (user, port, private key path in OpenSSH `.pem` format). The CLI infers nothing: a missing declaration is a validation error that names the missing key.
- **BREAKING**: `catalyst provision` requires `deployment.provider`. An existing `aurora.yaml` without it fails with an error that tells the developer to add `deployment.provider: plesk`. The other commands (`deploy`, `env`, `sheets`, `pipeline`) do not read the key and keep working unchanged.
- **The provider is resolved once per run.** `plesk` runs the current Plesk/IONOS/GitHub choreography unchanged. `coolify` runs the new server-provisioning flow.
- **Server provisioning for `coolify`** (`catalyst provision`): for each distinct server of the selected environments, the CLI connects over SSH from the developer laptop, uploads an Ansible playbook shipped inside the npm package, installs a pinned `ansible-core` on the target, and runs the playbook there in local mode. The playbook applies:
  - Ubuntu security updates and `unattended-upgrades` (security origin, daily, with the declared reboot policy); `provision --full-upgrade` also upgrades every other package, on request;
  - SSH key-only login, applied only after a key login has been proven;
  - `fail2ban` with an explicit `sshd` jail;
  - a host firewall (`ufw` + `ufw-docker` on the `DOCKER-USER` chain) that opens 22, 80 and 443 only;
  - Docker and Coolify through the official `install.sh`, pinned to the declared version, with `AUTOUPDATE=false` and the declared admin account.
- **Re-running is safe**: a second run on a compliant server changes nothing. It never regenerates Coolify's `APP_KEY` and never runs two installs at the same time.
- **New `catalyst provision audit`**: detects drift by running the same playbook with `--check --diff`, then probes the server's ports from the laptop to confirm that the closed ports are actually closed. It exits non-zero on drift or on an unexpectedly open port.
- **New remote-execution capability**: a reusable SSH port/adapter. It passes arguments without shell interpolation, uploads files, and delivers secrets (the optional sudo password, the Coolify admin password) over stdin, never in argv or logs.
- The Coolify dashboard stays closed to the internet. The CLI prints the SSH tunnel command that reaches it.

### Non-goals / follow-ups

- **Delivery 2 (separate change)**: Coolify API bootstrap (enabling the API and issuing the first token, which has no official non-UI path), and the application layer through the Coolify REST API: project, environment, two Dockerfile applications with a base directory, Postgres, Redis, environment variables, domains, and the deploy hook pushed to GitHub secrets. Also the Coolify pipeline template, the Dockerfiles in the `catalyst new` template, the PM2-in-container question, and the remaining intents of the hosting port (`ensureApplication`, `ensureDatabase`, `ensureRouting`, `registerDeployTrigger`).
- **Delivery 3 (separate change)**: backups. An S3 destination, scheduled Postgres backups, a volume backup of the files directory, a backup of `/data/coolify/source/.env` (`APP_KEY`), and a tested restore.
- Provider-specific firewalls (Azure NSG, GCP, Hetzner) and cloud APIs are not built. The host firewall is the only firewall the CLI relies on.
- VPN connectivity to the server is the developer's responsibility.

## Capabilities

### New Capabilities
- `cli-server-provisioning`: the `deployment` declaration in the root `aurora.yaml`, provider resolution for `catalyst provision`, SSH remote execution with secret handling, the Coolify server layer applied through Ansible in local mode, and the `catalyst provision audit` drift check with an external port probe.

### Modified Capabilities
<!-- None: no existing spec under openspec/specs/ covers provision/deploy behavior. -->

## Architectural artifacts

These artifacts change the shape of `packages/cli`. Approving this proposal is the owner's consent to create them. None exists yet.

### A1. `deployment` section and `server.ssh` block in the root `aurora.yaml`
1. **Reason**: `domain/config.ts` parses only `project`, `server{host,plan}`, `environments.<env>.{back,front,server,source}` and `sheets`. It has no provider key, so `factories/adapter.factory.ts` hard-wires Plesk/IONOS/GitHub. Golden rule 1 requires the provider, the Coolify version and the reboot policy to be declared, not inferred.
2. **Conflicts checked**: `server.plan` is Plesk-specific and cannot carry a provider. Environment variables (`PLESK_*`/`IONOS_*` in `domain/credentials.ts`) suit secrets, not project shape. A per-environment provider was rejected in the brainstorm (decision D4: the provider is a project property). The module `*.aurora.yaml` schemas describe the domain, not infrastructure. None fits, so the project-level `deployment` key extends the existing root file.
3. **Impact**: `config.ts` and `aurora.example.yaml` change, and `provision` gains a mandatory key (BREAKING for existing Plesk projects, which need one line). Delivery 2 adds its application-level keys under `deployment.coolify`. Removing it later means reverting to a hard-wired provider.
4. **Documentation**: `aurora.example.yaml` (canonical commented example), `packages/cli/CLAUDE.md` ("Provision Module" section), and a pointer from `.claude/skills/catalyst-cli/SKILL.md`.

### A2. `PlatformPort` (intent `ensurePlatform` + `auditPlatform`) and its Coolify adapter
1. **Reason**: `ports/hosting.port.ts` is Plesk-shaped (`createSubscription`, `disableProxyMode`, `enableNodeJs`, …), and `services/deploy.service.ts:51-115` hard-codes the Plesk sequence. Coolify has no subscriptions or proxy mode. Installing and hardening the platform is a responsibility that does not exist today, because Plesk was assumed to be pre-installed.
2. **Conflicts checked**: adding methods to `HostingPort` would force Plesk to implement a meaningless `ensurePlatform` and keep the Plesk-shaped leak. A full re-expression of `HostingPort` into all five intents now would build four intents that delivery 1 does not use (YAGNI). A separate, intent-level port covering only the platform keeps Plesk untouched and its tests green.
3. **Impact**: the composition root selects adapters by provider. Delivery 2 adds the remaining intents beside this port. Each future provider (Azure, GCP) is one more adapter.
4. **Documentation**: `packages/cli/CLAUDE.md` (Provision Module architecture tree) and the JSDoc of the port.

### A3. `RemoteShellPort` and its OpenSSH adapter
1. **Reason**: the only remote execution today is the private `execSsh` in `adapters/plesk-hosting.adapter.ts:336-342`. It builds a double-quoted string for `execSync`, with no escaping, no file upload and no stdin, and it uses `StrictHostKeyChecking=no`. It cannot carry a sudo password or upload a playbook safely. `SshPort` only generates key pairs.
2. **Conflicts checked**: extending `SshPort` would mix key generation with session execution. Reusing `execSsh` would spread the injection-prone string building. A library (`ssh2`/`node-ssh`) adds a dependency and its own key-format handling, while the system `ssh`/`scp` binaries are already a prerequisite (`ssh-keygen` shell-out). A new port backed by `execFile`/`spawn` with argument arrays fits.
3. **Impact**: the Plesk adapter can migrate to it later (out of scope). Delivery 2 reuses it.
4. **Documentation**: the JSDoc of the port, `packages/cli/CLAUDE.md`, and the README of A4 (secret-handling contract).

### A4. `packages/cli/ansible/` — Ansible playbook shipped in the npm package
1. **Reason**: decision D2 picks Ansible on the target in local mode. The playbook must ship with the CLI (`package.json#files` today contains only `bin`, `dist`, `oclif.manifest.json`), and `src/templates/` holds Eta generation templates, not runtime assets.
2. **Conflicts checked**: `src/templates/` would mislabel it and be copied by the codegen build. Bash scripts were rejected (idempotency and drift detection written by hand). cloud-init was rejected (first boot only, provider-dependent, and its docs advise against re-running it on production). No existing directory holds runtime infrastructure assets.
3. **Impact**: a new runtime asset category with its own verification path (a real VM; mocha cannot run it). `package.json#files` gains an entry. Its pinned `ansible-core` and collection versions become CLI-maintained constants.
4. **Documentation**: `packages/cli/ansible/README.md` (what belongs here, what does not, how to verify it), plus a pointer from `.claude/skills/catalyst-cli/SKILL.md`.

### A5. `catalyst provision audit` subcommand
1. **Reason**: decision D6. Drift on a hardened server (a reopened port, a re-enabled password login, an unpinned Coolify upgrade) is invisible without a check.
2. **Conflicts checked**: `catalyst provision --dry-run` does not exist. A flag on `provision` would mix a read-only command with a mutating one under one name. A new top-level `audit` topic would separate it from the `provision` declaration it audits. A subcommand under the existing `provision` topic fits.
3. **Impact**: one new oclif command file, plus the oclif-generated `docs/provision.md`.
4. **Documentation**: the command's `description`/`examples` (rendered into `packages/cli/docs/provision.md`) and the README of A4.

## Business rules affected

None. The change touches only `packages/cli` (the generator/CLI tooling). No bounded context of the business-rules catalog (`blueprint/business-rules-index.json`: automation, business-partner-portal, common, dashboard, hub, iam, northwind, o-auth, production-planning, reporting, sap-integration, tools) is involved, and no new rule is created.

## Harness rules applicable

None. No active rule in `blueprint/harness-rules-index.json` has a `byPath` pattern that matches `packages/cli/**`. The patterns cover `backend/src/**`, `frontend/src/**`, `docs/{business,harness}-rules/README.md`, `scripts/packager/**` and `scripts/rebuild-core-packages.sh`. `HR-PORTS-001` (keyword "ports") governs `backend/src/@aurora/**` and `frontend/src/@aurora/**` only. The mirror regeneration of the edited skill is produced by `scripts/packager/**` and does not edit that path, so `HR-ARTIFACTS-001` is honored (COMPLY: the mirror is regenerated, never hand-edited).

## Impact

- **Code**: `packages/cli/src/deploy/` (`domain/config.ts`, `domain/model.ts`, `factories/adapter.factory.ts`, new ports `platform.port.ts` and `remote-shell.port.ts`, new adapters for OpenSSH and the Coolify platform, new domain modules for the playbook variables, the audit verdict and the port probe), `src/commands/provision/index.ts`, the new `src/commands/provision/audit.ts`, the new `packages/cli/ansible/`, `package.json#files`, and `aurora.example.yaml`.
- **Tests**: new mocha suites under `packages/cli/test/deploy/`. The existing Plesk suites (`plan-resolver`, `plan-builder`, `config`, `sops`, `trigger`) stay green, and the config fixtures gain `deployment.provider` where `provision` is exercised.
- **Runtime dependencies**: the developer laptop needs only the OpenSSH client (`ssh`, `scp`). The target is Ubuntu LTS with internet access to the Ubuntu mirrors, PyPI (for `ansible-core`), the Docker repositories, GitHub (for `ufw-docker` and the pinned `install.sh`) and the Coolify registry. Coolify requires at least 2 CPU, 2 GB RAM and 10 GB disk.
- **Security surface**: SSH access, root-level changes, firewall rules and secrets (the sudo password and the Coolify admin password). `/security-review` is mandatory before the verification gate.
- **Docs**: `packages/cli/CLAUDE.md`, `packages/cli/ansible/README.md`, `aurora.example.yaml`, `packages/cli/notes/2026-06-18-coolify-multitarget-brainstorm.md` (status update), and `.claude/skills/catalyst-cli/SKILL.md` (pointer, then mirror and registry regeneration).
