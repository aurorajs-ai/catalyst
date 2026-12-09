## Context

See proposal.md - Why. The deploy code in `packages/cli/src/deploy/` has two provisioning paths that share almost nothing:

```
provision --+-- coolify --> ProvisionService --+--> IonosDnsAdapter    (shared: stays)
            |                                  +--> GithubCiCdAdapter  (shared: stays)
            |                                  +--> Coolify*/OpenSsh adapters
            +-- plesk ----> DeployService -----+--> IonosDnsAdapter, GithubCiCdAdapter
                                               +--> PleskHostingAdapter, SshKeygenAdapter (Plesk only)
```

- `provision/index.ts` is the only place that forks by provider. `deploy`, `env`, `backup` and `pipeline` have no provider switch.
- `plan-builder.ts` mixes one shared function (`resolveEnvironments`, imported by `deploy`, `env encrypt`, `env decrypt`, `provision` and `provision audit`) with Plesk-only plan building. `deriveNodeEnv` has no caller outside `buildPlans`.
- `loadConfig` (`config.ts`) copies known keys into typed fields and ignores every other key. There is no schema.
- `packages/cli` is not a workspace member: run `pnpm --dir packages/cli install` once per worktree, then `pnpm cli:test` and `pnpm cli:build` from the root.

## Goals / Non-Goals

**Goals:**
- After the change, no source, test, template or document of the CLI describes or runs the Plesk path.
- The Coolify path, the IONOS DNS adapter and the GitHub CI/CD adapter behave exactly as before.

**Non-Goals:**
- A check that rejects retired or unknown keys in `aurora.yaml`. Unknown keys stay ignored (owner decision, 2026-10-18).
- The Plesk field of the `hub` BC (`blueprint/hub/app.aurora.yaml`, `hub-app.dto.ts` and their mirrors): it is product data, not the CLI provider.
- Generic "Plesk-style restricted hosting" remarks in `backend/.claude/skills/catalyst-schema-migrations/SKILL.md` and `backend/src/database/migrations/drizzle/README.md`: they describe a class of hosting for migrations, not the CLI provider.
- Removing CNAME support from `IonosDnsAdapter`. The adapter is a general DNS capability; only the Plesk path used CNAME, but trimming an adapter's capability is not part of retiring a provider.

## Decisions

### D1. `resolveEnvironments` moves to `packages/cli/src/deploy/domain/environments.ts`; `plan-builder.ts` is deleted

`resolveEnvironments` is environment selection, not plan building. A file named after what it does keeps the five importers readable. Its tests move from `test/deploy/plan-builder.test.ts` to `test/deploy/environments.test.ts`, unchanged. `deriveNodeEnv` is deleted with its tests, because its only caller is `buildPlans`.

- Alternative: keep `plan-builder.ts` with only `resolveEnvironments`. Rejected: the name would describe code that no longer exists.
- Alternative: move it into `config.ts`. Rejected: `config.ts` parses the file; environment selection by flag is a separate concern used by commands.

### D2. The provider list becomes `['coolify']`; the existing validation produces the error

`PROVIDERS` in `deployment-resolver.ts` keeps its role. With only `coolify` in it, `plesk` falls into the existing "not in the list" branch, whose message already names `deployment.provider`, the found value and the accepted values. The trailing hint "Plesk projects: add …" is deleted. `ResolvedDeployment` loses its `{ provider: 'plesk' }` member, and `assertNoBackupsUnderPlesk`, `backupsUnderPlesk` and `needsCoolify` are deleted. `provision/audit.ts` loses its own "provision audit supports coolify" guard: it runs after `resolveDeployment`, which now returns only the `coolify` member, so the guard is unreachable (and the type checker flags the comparison once the union has one member).

`resolveBackupTarget` keeps its `provider !== 'coolify'` check: it guards the `backup` commands, which call it before `resolveDeployment`, and it is not part of the Plesk path. The backup tests that used `'plesk'` as the wrong provider switch to `'azure'`.

### D3. Retired keys leave the model; no detector

`ftp_login`, `startup_file`, `dns_record_type`, `dns_value` and `server.plan` are deleted from the `Raw*` interfaces, from `TargetConfig`/`ServerConfig` and from the `parse*` functions. `ServerConfig.plan` was required in the type even though Coolify never set it; it disappears. A YAML that still holds those keys loads without error, like any other unknown key. The root `aurora.yaml` holds none of them today (measured 2026-10-18); `aurora.example.yaml` loses them in this change.

- Alternative: a list of retired paths checked in `loadConfig`. Rejected by the owner: no per-project check; verify the repository's own files once.

### D4. `DatabaseType` becomes `'postgresql'`; the parsed value stays a string until validation

`'mysql'` is meaningful only to Plesk. `validateDatabase` already rejects any value other than `postgresql` for Coolify (`cli-app-deployment` keeps its "mysql is rejected" scenario). So that the narrowed type does not lie about unvalidated input, the field that `loadConfig` fills from the YAML holds `string`, and the resolved type that `deployment-resolver.ts` produces holds `DatabaseType`.

### D5. `provision` drops the Plesk-only flags; oclif rejects them

`--ftp-password`, `--db-password`, `--plesk-ssh-user`, `--skip-hosting`, `--skip-dns`, `--skip-ssh`, `--skip-cicd` and `--target` are read only by the Plesk branch (the Coolify branch receives only `--env`, `--config` and `--full-upgrade`). Deleting them makes oclif fail with its standard "Nonexistent flag" error, which is the visible signal a caller needs. `scanEnvPasswords` and the `<ENV>_FTP_PASSWORD`/`<ENV>_DB_PASSWORD` reading go with them. The description and examples describe only Coolify.

### D6. Child-process scrub list

`PLESK_API_KEY` leaves `CLI_SECRET_ENV_VARS` in `child-env.ts`; `IONOS_API_KEY` stays because the Coolify path reads it when `deployment.dns.provider: ionos`. `PLESK_HOST` and `PLESK_SSH_KEY` were never in the list; they disappear with `credentials.ts`.

### D7. Root `nginx.conf` and the packager mirror (HR-ARTIFACTS-001)

The root `nginx.conf` is a Plesk "Additional nginx directives" snippet, read only by `plan-resolver.ts`. It is deleted, removed from the copy list in `scripts/packager/monorepo.mjs` and from the `paths:` list of `.github/workflows/cli-template-drift-check.yml`. `node scripts/packager/publish.mjs` then regenerates the mirror, which must delete `templates/monorepo/nginx.conf` and update `templates/monorepo/.claude/skills/catalyst-cli/SKILL.md`. This honors HR-ARTIFACTS-001: the mirror stays tracked behind its drift gate, and the gate stays green because the regenerated tree is committed. The Coolify frontend `Dockerfile` writes its own nginx config and does not read this file.

### D8. Pipeline sets and the monorepo workflow

`templates/pipeline/github/plesk/` is deleted. `catalyst pipeline` lists set directories at run time and auto-selects a list with one entry, so it copies `github/coolify` without asking and needs no code change. `templates/pipeline/README.md` stops naming Plesk as an example. `.github/workflows/deploy-unified.yml` is the inherited Plesk workflow; it never ran in this repository and nothing references it, so it is deleted.

### D9. Generated CLI docs

`packages/cli/docs/provision.md` is produced by `oclif readme --multi`, which only `prepack` runs, after `build` and `oclif manifest`, so it is regenerated on every `pnpm release:cli`. Running that chain here would need a build, which `packages/cli/CLAUDE.md` forbids after changes. The file is therefore edited by hand to match the new command: the Plesk wording leaves the description, and the removed flags and examples leave the usage block. The next release regenerates it from the same command source, so a hand edit that matches `provision/index.ts` produces no surprise there.

- Alternative: run the prepack chain now. Rejected: it builds `dist/`, against the package rule, and the release regenerates the file anyway.

### D10. Test strategy

Runner: `pnpm cli:test` (mocha via `pnpm --dir packages/cli test`; `posttest` also runs eslint). The one behavior change with logic, "`plesk` is an unknown provider", goes test-first: the existing Plesk tests in `deployment-resolver.test.ts`, `provision/index.test.ts` and `provision/audit.test.ts` are rewritten to expect the unknown-provider error naming `coolify` and fail before `PROVIDERS` changes. Tests that only cover deleted code (`plan-builder.test.ts` except `resolveEnvironments`, `plan-resolver.test.ts`, the `github/plesk` block of `pipeline/index.test.ts`, the Plesk example test in `aurora-example.test.ts`) are deleted with that code. `github-cicd.adapter.test.ts` keeps its ordering test under a provider-neutral title. `config.test.ts` fixtures lose `plan` and the `dns_record_type` default test. The Coolify-path IONOS check stays covered by the existing "case 1" tests in `provision/index.test.ts`.

### D11. Historical notes stay

`packages/cli/notes/2026-06-18-coolify-multitarget-brainstorm.md` is a dated record of a past discussion, not documentation of the present CLI. It stays unchanged and is an expected hit of the final `rg -i plesk` sweep.

## Risks / Trade-offs

- [A project still declares `deployment.provider: plesk`] → `catalyst provision` fails before any remote action with an error that lists `coolify`. No silent behavior: this is the intended signal.
- [A YAML keeps `ftp_login` or `server.plan`] → the CLI ignores them silently. Accepted by the owner; the example and the guide no longer show them, so new projects do not add them.
- [The mirror regen leaves `templates/monorepo/nginx.conf` behind] → verify with `git status -- packages/cli/src/templates` after `publish.mjs`; the drift gate fails the PR otherwise.
- [The hand-edited `docs/provision.md` differs from what `oclif readme` would print] → the next release overwrites it from `provision/index.ts`; the edit only removes Plesk text and the deleted flags, so the two converge.
- [Deleting shared-looking code by mistake] → each deleted symbol was measured as Plesk-only (no importer outside the Plesk files). A type check without emitting (`pnpm --dir packages/cli exec tsc --noEmit -p .`) fails at any surviving reference, and `pnpm cli:test` compiles the tests through mocha's TypeScript loader.
