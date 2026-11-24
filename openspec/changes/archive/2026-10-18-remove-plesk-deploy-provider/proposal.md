## Why

The owner retired Plesk as a deployment target (T-160.2: «Plesk descartado»; T-160: «ese destino se retira»), and Coolify is now the only target `catalyst provision` is meant to prepare. The CLI still accepts `deployment.provider: plesk` and ships its whole path, so a reader of `aurora.example.yaml`, the README or the skill meets Plesk-only options such as `ftp_login` with no sign that they do not apply to Coolify (tracked as T-289).

## What Changes

- **BREAKING**: `deployment.provider` accepts only `coolify`. `plesk` becomes an unknown value, rejected by the existing provider validation with an error that names the key and lists the accepted values. The "Plesk projects: add …" hint disappears from that error.
- **BREAKING**: `catalyst provision` loses the flags only the Plesk path read: `--ftp-password`, `--db-password`, `--plesk-ssh-user`, `--skip-hosting`, `--skip-dns`, `--skip-ssh`, `--skip-cicd` and `--target`, with their environment variables (`FTP_PASSWORD`, `DB_PASSWORD`, `<ENV>_FTP_PASSWORD`, `<ENV>_DB_PASSWORD`, `PLESK_SSH_USER`). The command description and examples stop naming Plesk and FTP.
- Remove the Plesk provisioning code: `DeployService`, `PleskHostingAdapter`, `HostingPort`, `SshKeygenAdapter`, `SshPort`, `credentials.ts`, `plan-resolver.ts`, the plan-building part of `plan-builder.ts`, the Plesk types of `model.ts` (`DeploymentPlan`, `SubscriptionResult`, `PleskCredentials`, `DeployCredentials`, `DeployTarget`, `SshKeyPair`), `createAdapters`, the Plesk branch of `deployment-resolver.ts` and `backupsUnderPlesk`. `DatabaseType` loses `'mysql'`.
- `resolveEnvironments` survives the removal of `plan-builder.ts`: `deploy`, `env encrypt`, `env decrypt`, `provision` and `provision audit` use it.
- The CLI stops reading the keys that only the Plesk path read: `front`/`back` `ftp_login`, `startup_file`, `dns_record_type`, `dns_value`, and `server.plan`. They leave the `config.ts` model. No new check rejects them: unknown keys keep being ignored, as every other unknown key is today (owner decision, 2026-10-18). `dns_zone`, `dot_env_enc` and `env_configuration` stay, because Coolify reads them.
- The Plesk-only environment variables `PLESK_API_KEY`, `PLESK_HOST` and `PLESK_SSH_KEY` leave the code, the child-process scrub list and the documentation. `IONOS_API_KEY` stays.
- Remove the `github/plesk` pipeline set, the monorepo workflow `.github/workflows/deploy-unified.yml` and the root `nginx.conf` (Plesk "Additional nginx directives"), then regenerate the packager mirror, so `catalyst new` stops shipping that file.
- Remove every mention of Plesk and of Plesk-only keys from `aurora.example.yaml`, `packages/cli/README.md`, `packages/cli/CLAUDE.md`, `packages/cli/docs/provision.md`, the `catalyst-cli` skill and the main specs.
- The shared adapters stay and keep working: `IonosDnsAdapter` (with its CNAME support) and `GithubCiCdAdapter`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cli-server-provisioning`: the provider requirement accepts only `coolify`; the requirement "Plesk provisioning is unchanged" is removed.
- `cli-backups`: the requirement "Backups are declared, never inferred" drops the sentence about `backups` under the `plesk` provider.

## Business rules affected

None. The catalog has no bounded context for the CLI (`blueprint/business-rules-index.json` → `byBoundedContext` lists automation, business-partner-portal, common, dashboard, hub, iam, o-auth, northwind, production-planning, reporting, sap-integration, tools), and no `byPath` entry matches `packages/cli/**`, `scripts/packager/**`, `.github/**`, `nginx.conf` or `openspec/specs/**`. The Plesk field of the `hub` BC is out of scope.

## Harness rules applicable

- HR-ARTIFACTS-001 COMPLY — the packager mirror under `packages/cli/src/templates/{backend,frontend,monorepo}` stays tracked behind its drift gate; this change regenerates it with `node scripts/packager/publish.mjs` after removing `nginx.conf` from the root and from `scripts/packager/monorepo.mjs`, so the gate stays green.

## Impact

- Code: `packages/cli/src/deploy/**` (adapters, ports, services, domain, factory), `packages/cli/src/commands/provision/index.ts` and the five commands that import `resolveEnvironments`.
- Templates: `packages/cli/src/templates/pipeline/github/plesk/` and `templates/pipeline/README.md`; the mirrored `templates/monorepo/nginx.conf` and `templates/monorepo/.claude/skills/catalyst-cli/SKILL.md`.
- Monorepo: root `nginx.conf`, `.github/workflows/deploy-unified.yml`, `.github/workflows/cli-template-drift-check.yml` (`paths:`), `scripts/packager/monorepo.mjs`.
- Tests: the Plesk cases in `packages/cli/test/**` are deleted or re-pointed to an unknown provider value.
- Users: a project that still declares `deployment.provider: plesk` or passes a removed flag gets an error from `catalyst provision`. `catalyst pipeline` no longer prompts for a hosting platform, because only `coolify` remains.
