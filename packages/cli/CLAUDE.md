# Aurora Catalyst CLI Project

aurora-catalyst is a TypeScript CLI application built on the [oclif](https://oclif.io/) framework. It runs as an ES module on Node.js >= 24 and is published to npm as `aurora-catalyst-cli` with the binary name `catalyst`.

## Rules

- IMPORTANT!! When completing a workflow, provide a summary table with two
  columns: Skills Used and Role Performed.
- Never build after changes.
- Never use cat/grep/find/sed/ls. Use bat/rg/fd/sd/eza instead. Install via brew
  if missing.
- When asking user a question, STOP and wait for response. Never continue or
  assume answers.
- Never agree with user claims without verification. Say "Let me check" and
  check code/docs first.
- If user is wrong, explain WHY with evidence. If you were wrong, acknowledge
  with proof.
- Always propose alternatives with tradeoffs when relevant.
- Verify technical claims before stating them. If unsure, investigate first.

## Documentation conventions

Project documentation is partitioned by concern. Putting prose in the wrong place creates noise:

- **`CLAUDE.md` (this file)** — present-state invariants, conventions, commands, architecture. Reads as a snapshot of *what is*, not *what changed*. No SPEC-N tags, no "Migration note" subsections, no time-bound prose tied to a specific change.
- **`openspec/specs/<capability>/spec.md`** — formal capability requirements (SHALL / MUST / MAY), authored via OpenSpec deltas. Detailed contracts, scenarios, heuristic tables live here, NOT in CLAUDE.md.
- **`openspec/changes/<change>/design.md`** — decision rationale at the time the change was proposed (frozen historical record once archived).
- **`openspec/changes/archive/<date>-<change>/archive-memo.md`** — transient migration notes, regen warnings, rollout hints, follow-up pointers. This is the canonical home for "modules regenerated after this SPEC will see X" prose.

Active deferrals (a widget temporarily disabled at codegen pending a future change) are documented in `CLAUDE.md` as **present-state invariants** ("widget X is currently disabled at codegen") with a tracking pointer to the future change — NOT as past-tense migrations ("X was deferred in SPEC-N").

Migration notes from past changes do NOT live in `CLAUDE.md` — look in the relevant archive memo under `openspec/changes/archive/`.

## Compatibility leftovers

A compatibility leftover is code, a comment or a guide that serves only projects, environments or data of an older version. It is born with the condition that removes it: the change that adds it writes the condition beside it, in this form.

- Code: `// COMPAT: remove when <condition>. <what it serves>`
- Markdown: `<!-- COMPAT: remove when <condition>. <what it serves> -->`, under the heading or before the paragraph.
- Several parts: one part carries the condition, and each other part says `COMPAT: removed with <symbol or file>`.

| `<condition>` | Use it for | How to check it |
| --- | --- | --- |
| `every project is on catalyst-cli > X` | What a project needs to upgrade or generate | `cliVersion` in the `aurora.lock.yaml` of the `main` branch of each project |
| `every environment is on catalyst-cli > X` | What a deployment needs | `git show "origin/environments/<env>:aurora.lock.yaml"` for each environment of each project |
| Any other fact that a person can look up | Data that no version describes, such as a spreadsheet | The comment names where to look |

`X` is the `version` of `packages/cli/package.json` when you write the comment: the next version has no number yet. The `aurora.lock.yaml` of this monorepo does not count, because `catalyst upgrade` does not run here.

The inventory, without the generated scaffold mirror, is this command:

```bash
git grep -nE 'COMPAT: remove(d with| when)' -- ':!packages/cli/src/templates/'{backend,frontend,mobile,monorepo}
```

At the end of each round of project upgrades, check every condition and delete what no project, environment or data needs, with its tests, specs and guides.

## Common Commands

Package manager: **pnpm**. `packages/cli` is deliberately NOT a member of the root pnpm workspace (see `openspec/changes/consolidate-cli-into-monorepo/specs/cli-workspace-package/spec.md`, promoted to `openspec/specs/cli-workspace-package/` once the change is archived) — it installs and tests itself independently via its own `pnpm-workspace.yaml`/`pnpm-lock.yaml`. From the monorepo root: `pnpm cli:build` / `pnpm cli:test` (or `pnpm --dir packages/cli <script>`); `pnpm --filter` does not reach it. From inside this directory, plain `pnpm install`/`pnpm test` work as usual.

| Task              | Command                                                             |
| ----------------- | ------------------------------------------------------------------- |
| Install deps      | `pnpm install` (use `--frozen-lockfile` in CI)                      |
| Build             | `pnpm build` (cleans `dist/` then compiles with `tsc`)              |
| Test              | `pnpm test` (`tsc -p test` via `pretest`, Mocha + Chai, lint via `posttest`) |
| Run single test   | `pnpm exec mocha --forbid-only "test/commands/hello/index.test.ts"` |
| Lint              | `pnpm lint` (`oxlint --type-aware`, config in `.oxlintrc.json`)²     |
| Run CLI (dev)     | `./bin/dev.js <command>` (reads `src/`, no rebuild)¹                |
| Run CLI (prod)    | `./bin/run.js <command>` (requires build first)                     |
| Prepack           | `pnpm prepack` (runs `build`, then creates oclif.manifest.json + updates README) |

¹ `bin/dev.js` runs on plain `node`. In development (and under `@oclif/test`'s `runCommand`), oclif maps `package.json::oclif.commands` (`./dist/commands`) to `src/commands` through `tsconfig.json`, but only after it registers a loader: it tries `tsx`, then `ts-node`, and falls back to `dist/` silently when neither resolves (`@oclif/core` `config/ts-path`, which has no native type-stripping path). That is the only reason `tsx` is a devDependency. With it, commands, their imports and the `.eta` templates (located from `import.meta.url`) are read from `src/`: an edit shows without rebuilding, whether `dist/` exists or not. `bin/run.js` reads `dist/` only, so it needs `pnpm build` (`tsc -b && node scripts/copy-templates.mjs`, which copies only the files git does not ignore).

² `.oxlintrc.json` lists its rules explicitly (the `correctness` category is off) and ignores the packager's template mirror. `pnpm lint` passes `--disable-nested-config` because the mirrored `src/templates/backend/application/.oxlintrc.json` loads JS plugins this package does not install. oxlint honours `eslint-disable` comments.

## Architecture

**oclif command pattern:** Commands live in `src/commands/` as classes extending `Command`. Directory nesting creates command topics — e.g., `src/commands/hello/world.ts` maps to `aurora hello world`. The topic separator is a space.

**Key oclif conventions:**

- Each command file exports a default class with `static args`, `static flags`, and an async `run()` method
- Commands are auto-discovered from the `dist/commands/` directory (configured in `package.json` under `oclif.commands`)
- Built-in plugins: `@oclif/plugin-help` (help command) and `@oclif/plugin-plugins` (dynamic plugin management)

**Module system:** ES modules (`"type": "module"` in package.json, `"module": "Node16"` in tsconfig). Use `import`/`export` syntax, not `require`.

**TypeScript runs on Node's type stripping (no ts-node).** Mocha loads the test files and their imports directly, and Node only erases types; oclif loads the commands through `tsx` (footnote ¹). Two rules bind every file under `src/` and `test/`, so the code runs under either:

- A relative import names the `.ts` file (`from './model.ts'`). `rewriteRelativeImportExtensions` turns it into `.js` in `dist/`. A string that represents GENERATED code keeps `.js`: it is output for the consumer project, not an import of this package.
- Only erasable syntax: no parameter properties, `enum`, `namespace` or `import =`. `erasableSyntaxOnly` makes `tsc` fail on them.

Node checks no types, so `pnpm test` runs `tsc -p test` first (`pretest`), and `pnpm build` checks `src/`.

**Test structure:** Tests mirror the command directory structure under `test/commands/`. Tests use oclif's `runCommand` helper from `@oclif/test` and Chai `expect` assertions.

## Provision Module (Ports & Adapters)

The `provision` command automates Aurora project infrastructure setup. The provider is declared in `aurora.yaml` (`deployment.provider`: `coolify`, the only accepted value) and is never inferred: a missing or unknown value stops the command before any credential is read. It supports multi-environment configs.

`coolify`: the server layer (hardening, firewall, Docker, Coolify at a pinned version, its API enabled, the deploy account) applied over SSH by an Ansible bundle, then the application layer per environment through the Coolify API (`ProvisionService`).

**Commands:** `aurora provision [--env dev] [--full-upgrade]`, `aurora provision audit [--env dev]`. `--full-upgrade` also upgrades every installed package, which can upgrade Docker and restart Coolify and the applications; without it only security updates are applied. The audit never takes it.

**Architecture:** Hexagonal / Ports & Adapters pattern under `src/deploy/`:

```
src/deploy/
  domain/       model.ts (value objects), config.ts (YAML loader), environments.ts (environment selection by `--env`),
                deployment-resolver.ts (validates `deployment` + `server.ssh`), admin-password.ts, admin-email-domain.ts, preflight.ts, playbook-vars.ts,
                ansible-recap.ts, ssh-args.ts, port-probe.ts, privilege.ts (Coolify), sops.ts (decryptToString), runtime-config.ts, oauth-keys.ts,
                deploy-key.ts (in-memory ed25519 key, keep/rotate plan), known-hosts.ts, curl-config.ts, coolify-token.ts,
                coolify-desired-state.ts, coolify-diff.ts,
                backup-declaration.ts (validates `deployment.backups` and `environments.<env>.backups`), backup-secrets.ts, backup-rclone-config.ts,
                backup-settings.ts, backup-entry-point.ts (argv, parsers and exit-code errors of the server script), backup-target.ts
  ports/        dns.port.ts, cicd.port.ts, logger.port.ts, platform.port.ts, remote-shell.port.ts, application.port.ts, backup.port.ts
  adapters/     ionos-dns, github-cicd, cli-logger, coolify-platform, coolify-application, coolify-backup, coolify-session (the per-run Coolify token), openssh-remote-shell
  services/     provision.service.ts; orchestration using only ports
  factories/    adapter.factory.ts (composition root: createCoolifyAdapters, createCoolifyRun)
```

The command resolves the provider once (`resolveDeployment`) and hands the result to `ProvisionService`.

**Key design decisions:**

- Business logic (`ProvisionService`) depends only on port interfaces, never on adapters directly. To swap providers (e.g., Cloudflare DNS instead of IONOS), add a new adapter and update the factory.
- Secrets come from env vars (no interactive prompts) for CI/CD compatibility.
- LoggerPort allows injecting a silent logger in tests or routing progress to a UI.

**Configuration:** Projects provide an `aurora.yaml` (see `aurora.example.yaml` for the canonical schema, including the commented `deployment` block with the backup destination fields and secrets per type, the `server` SSH block, and the per-environment `back` / `front` targets and `backups` schedule). Each env can override the global `server:` and define `back:` / `front:` targets.

**Credentials (env vars):** `CATALYST_SUDO_PASSWORD` (only when the SSH user's sudo asks for a password), `CATALYST_COOLIFY_ADMIN_PASSWORD` (only while the Coolify root user does not exist), `CATALYST_GHCR_TOKEN` (a classic token with `read:packages`, for the server's `docker login ghcr.io`; not needed when the server already holds a `ghcr.io` credential), `SOPS_AGE_KEY_FILE` (the age key; default `<back.dir>/.keys/age.txt`), `IONOS_API_KEY` (read only when `deployment.dns.provider: ionos` is declared), and the backup destination secrets `CATALYST_BACKUP_S3_ACCESS_KEY`, `CATALYST_BACKUP_S3_SECRET_KEY`, `CATALYST_BACKUP_AZURE_KEY`, `CATALYST_BACKUP_GCS_CREDENTIALS_FILE`, `CATALYST_BACKUP_SFTP_PASSWORD` or `CATALYST_BACKUP_SFTP_KEY_FILE`, `CATALYST_BACKUP_FTPS_PASSWORD` and `CATALYST_BACKUP_ENCRYPTION_PASSWORD` (only those of the declared type, read by `provision` only when a selected environment declares `backups`). The secret ones are in `CLI_SECRET_ENV_VARS`, so no spawned process inherits them.

**Coolify:** `PlatformPort` (`ensurePlatform`, `auditPlatform`) speaks intent; `CoolifyPlatformAdapter` implements it by uploading `ansible/coolify-server/` through `RemoteShellPort` (system OpenSSH client, key-only, arguments as arrays) and running it on the target with a pinned `ansible-core` virtualenv. `ProvisionService` checks the admin email domain, runs one server at a time, re-checks SSH access after an SSH change, prints the dashboard SSH tunnel and, for `provision audit`, combines the playbook's drift with the port probe (the declared SSH port open; 8000, 6001, 6002 closed). The audit never runs the bootstrap. Secrets come from the environment and travel only on the remote process's standard input. The bundle's contents, pins and operating notes are in `ansible/README.md`.

**Coolify application layer:** `ApplicationPort.ensureApplications(environmentTarget)` creates and aligns, per environment, the Coolify project and environment, PostgreSQL and Redis when declared, the backend and frontend docker-image applications, the uploads volume, the backend variables, the deploy trigger and its GitHub secret and variables. `CoolifyApplicationAdapter` sequences it; `coolify-desired-state.ts` and `coolify-diff.ts` are pure (request bodies, and the diff against the API shapes measured on a real server), so a second run reports zero changes. Resources are identified by name and never deleted. A differing `ports_exposes` on an existing application is an error, since Coolify's proxy does not apply it. `ProvisionService.provision(targets, run)` takes a `ProvisionRun` (the application port, the required `chooseDeployKeys`, and a DNS port only when `deployment.dns.provider` is declared); `adapter.factory.ts` reads every local input first (`readCoolifyAppSecrets`: decrypted file, OAuth keys, registry token, one deploy key candidate per environment) and builds the run (`createCoolifyRun`), so a missing input stops the command before any remote call, except the OAuth pair: absent locally, it is resolved in the variables step, after the resources are aligned and before any variable is written (`<back.dir>/.keys/oauth-{private,public}.<env>.key`, never the pair of another environment; refused when the backend already holds `OAUTH_PRIVATE_KEY`, generated otherwise).

**Reporting role:** when an environment's decrypted file declares both `REPORTS_DATABASE_USER` and `REPORTS_DATABASE_PASSWORD` and the environment declares `back.database`, `CoolifyApplicationAdapter.ensureReportsRole` (after the PostgreSQL resource is read back) creates or aligns a read-only role inside the database container: `docker exec -i <uuid> psql` authenticated by the image's local socket, two scripts on stdin, each judged by its marker (`REPORTS_ROLE_STATE=` then `REPORTS_ROLE=created|aligned|unchanged`), never by exit code. `reports-role.ts` is pure (the declaration check, the SQL, the verifier comparison that decides whether the password is rewritten, the marker parsers). One variable without the other, a role equal to the database user, any `REPORTS_DATABASE_HOST`, or a `REPORTS_DATABASE_PORT`/`REPORTS_DATABASE_SCHEMA` different from the managed database's, fails in `readCoolifyAppSecrets` before any remote call; neither declared runs no role SQL. The plaintext password never leaves the CLI: Node derives the SCRAM-SHA-256 verifier (fresh salt, 4096 iterations), which is all the apply script on stdin carries, and only when the stored verifier differs; the password must be printable ASCII (PostgreSQL's SASLprep normalisation is not reproduced). A failure carries the stderr line carrying `ERROR:`, `FATAL:` or `psql: error:`, truncated. The first state read retries only while stderr shows the container is still starting.

**Transport and secret contract (application layer):** every API call is one `RemoteShellPort.run` of `curl --config -` on the server (`curl-config.ts`: constants plus a validated path in argv; the token, method and JSON body in a config on stdin). The per-run `root` session token is issued and revoked through `docker exec coolify php artisan tinker` (`coolify-token.ts`), judged by the `TOKEN=` marker and never by an exit code, and it is revoked in `finally`. The deploy token (`deploy`, `read`) is created and stored by one server-side pipe, so it never travels back over SSH. Decrypted variables, OAuth keys, deploy key halves, the registry token and database passwords come in through constructors and travel only on stdin; no secret reaches argv, a log line, a result or an error message (API errors carry the status, never the body). The private deploy key reaches only `CiCdPort.setSecrets`, and its fingerprint variable is written last as the commit marker.

**Deploy account:** the `deploy` role of the Ansible bundle holds the `catalyst-deploy` account and one restricted `authorized_keys` entry per environment, built from public keys only (`deploy_keys` playbook variable). `PlatformPort.readDeployKeys` reads the entries from the server (a missing file means none; any other failure throws).

**Self-hosted runner:** `environments.<env>.runner: true` (boolean, default `false`) is for a server GitHub-hosted runners cannot reach over SSH (behind a VPN). The `runner` role installs a pinned, checksum-verified `actions/runner` per deploy identity, under its own account (locked password, no sudo, outside `docker`) and a `catalyst-runner@<identity>` systemd unit, and removes the identities of the run that no longer declare it. Root never reads or writes through a path the runner account controls: the unpack, the service script copy and the registration run as that account from an empty environment (`env -i` + `setpriv`). `CoolifyPlatformAdapter` takes the `CiCdPort` to request one registration token per server in `ensure` mode (never in `audit`), sent only in the stdin secrets as `CATALYST_RUNNER_TOKEN`; requesting it needs admin rights on `project.repo`. The application layer writes `<ENV>_DEPLOY_RUNNER` (`["self-hosted","<project>-<env>"]`) and, for an environment without `runner`, calls the runner API only when that variable exists: it deregisters the runner, then deletes the variable last. The contract (files, owners, modes, outbound hosts) is "Runner contract" in `ansible/README.md`.

## Backup Module

`provision` sets up scheduled, off-server copies of an environment (database and uploads volumes) for the Coolify provider, and `catalyst backup list|run|restore --env <env>` (`src/commands/backup/`) operates them. The declarations are `deployment.backups.destination` (`s3`, `azure`, `gcs`, `sftp` or `ftps`) and `environments.<env>.backups` (`schedule`, `retention_days`); `resolveDeployment` validates them with every other error in one message, and `readBackupSecrets` (`adapter.factory.ts`) reads only the declared type's variables before any remote action. `backup list`, `run` and `restore` read no destination secret. The guide is "Backups" in `README.md`; the server side is "Backup contract" in `ansible/README.md`.

**`BackupPort`** (`ensureBackups`, `listCopies`, `runBackup`, `restoreCopy`, `lastSuccess`) speaks intent; `CoolifyBackupAdapter` implements it by running the entry point `/usr/local/lib/catalyst/catalyst-backup <subcommand> <identity> [<copy id>]` through `RemoteShellPort`, with `catalyst-backup`'s exit codes mapped to errors (`backup-entry-point.ts`). The script (`ansible/coolify-server/roles/backup/files/catalyst-backup`, POSIX `sh`) runs the job, the retention and the restore on the server; the CLI never orchestrates those steps itself, so the lock and the cleanup hold on the machine that has the data. `ProvisionService` calls `ensureBackups` after `ensureApplications` of each environment that declares `backups`, with the `resources` (backend and PostgreSQL uuids) the application layer returns, and `provision audit` prints each environment's last successful copy without changing its result.

**Secret contract:** the destination credentials, the encryption password and the restore token reach the server only on the standard input of the entry point (after the sudo password line), never in argv, an environment variable of a spawned process, a log line or an error message. A restore opens a per-run Coolify session with the abilities `deploy`, `write` and `read` (`coolify-session.ts`, never `root`) and revokes it in `finally`.

## Deploy Module (Pipeline Trigger)

The `deploy` command triggers CI/CD pipelines by pushing source branches to `environments/{env}`. GitHub Actions workflows are configured to run on `push` to `environments/**`.

**Command:** `aurora deploy [--env dev] [--dry-run]`

**Flags:** `--config` (`-c`), `--env` (filter environment), `--dry-run` (show commands without executing).

**Configuration:** Each environment in `aurora.yaml` has an optional `source` field (default: `'main'`) that specifies which branch to push. Example: `source: qa` pushes `qa` to `environments/prod`.

**Domain logic:** `src/deploy/domain/trigger.ts` — `triggerDeploy()` runs `git push origin {source}:environments/{env}`. Accepts injectable `GitRunner` for testing (follows `sops.ts` pattern).

**No `--target` flag** (the workflow filters by path changes). **No `--force` flag** (too dangerous for a deploy trigger).

## Pipeline sets

`aurora pipeline` records a **set** from `src/templates/pipeline/<ci-platform>/<hosting-platform>/` in `aurora.lock.yaml` (`pipeline: <ci>/<hosting>`) and installs it through the same render, commit on `aurora/scaffold` and `git merge` as `catalyst add`, with the same refusals (no lockfile, running CLI different from `cliVersion`, a bare locked name the CLI does not ship, no `aurora/scaffold`); it never copies into the working tree and has no overwrite flag (restore a pristine file with `git checkout aurora/scaffold -- <path>`). The files of a set are laid out as they land (`github/coolify` holds `.github/workflows/deploy.yml`, `backend/Dockerfile`, `frontend/Dockerfile` and their `Dockerfile.dockerignore`). Every later `add` and `upgrade` renders the declared set (`renderProject`); a lockfile without the field renders none, and the CLI never infers a set from the files present. A project that already holds the files adopts it with one `catalyst pipeline` run (add/add merge: clean when identical, conflicts once when different). The sets are read next to the compiled module (`dist/templates/pipeline` once built), and `pipeline/README.md` is never copied. What belongs in a set, and how to add one, is in `src/templates/pipeline/README.md`. The `github/coolify` workflow has two jobs per half: `build-<half>` (GitHub-hosted) pushes `<image>:<sha>` and `<image>:<env>` to GHCR; `deploy-<half>` (`permissions: {}`, one step) makes the SSH call to the deploy account's forced command and runs on `fromJSON(vars.<ENV>_DEPLOY_RUNNER)` when that variable exists, `ubuntu-latest` otherwise; the deployment guide is in `README.md` ("Deploy to Coolify").

## Env Module (SOPS)

The `env` topic provides encrypt/decrypt commands for `.env.{env}` files using SOPS (age).

**Commands:**

- `aurora env encrypt [--env dev]` — encrypts `.env.{env}` → `.env.{env}.enc`
- `aurora env decrypt [--env prod]` — decrypts `.env.{env}.enc` → `.env.{env}`

**Flags:** `--config` (`-c`), `--env` (filter environment), `--key-file` (default: `.keys/age.txt`, env: `SOPS_AGE_KEY_FILE`).

**Domain logic:** `src/deploy/domain/sops.ts` — `resolveSopsFiles()` resolves input/output paths, `executeSops()` runs sops with age key file. Accepts injectable `runner` for testing.

## Sheets Module (Google Sheets Sync)

The `sheets` topic provides bidirectional sync between Aurora YAML schemas (`./blueprint/{bc}/*.module.yaml`) and Google Sheets. Each bounded context maps to a spreadsheet.

**Commands:** `push`, `pull`, `diff`, `validate`, `list`. Common flags: `--config` (`-c`), `--bc` (bounded context name), `--all` (all BCs). Without `--bc` or `--all`, commands prompt interactively via `@inquirer/select`.

**Architecture:** Under `src/sheets/`:

```
src/sheets/
  domain/       types.ts (AuroraSchema, AuroraProperty, constants), auth.ts (Google Sheets API init)
  transformers/ property-transformer.ts, relationship-transformer.ts, pivot-transformer.ts
  validators/   schema-validator.ts
  sync/         yaml-to-sheet.ts (push), sheet-to-yaml.ts (pull), diff-engine.ts
```

**Authentication:** Base64-encoded Google service account JSON in `GOOGLE_SERVICE_ACCOUNT` env var. The `auth.ts` module decodes it and initializes `googleapis` with `sheets` scope.

**Rate-limit handling:** The client carries a gaxios `retryConfig` (`domain/retry.ts`, wired in `auth.ts`), so every call of every sheets command inherits it. Its custom `shouldRetry` is the single authority (it REPLACES the gaxios defaults): 429 retries on ANY method, POST included (gaxios excludes POST by default, and Sheets writes travel as POST) — waiting a full quota window (61s, quota is 60 reads + 60 writes/min/user); 408/5xx retry only on idempotent methods, with the short default backoff (on a POST like `deleteDimension` a 5xx is ambiguous and a retry could apply it twice); connection errors with no HTTP response never retry. Cap: 5 attempts. Commands authenticate through the shared `authenticateSheetsApi(spinner)`, which wires `createRateLimitSpinnerNotifier` so the 429 wait is visible on the spinner.

**Configuration:** Optional `sheets:` section in `aurora.yaml` with `bounded_contexts:` mapping BC name → `{ spreadsheet_id, description? }`. Parsed in `config.ts` as `SheetsConfig` with `boundedContexts` (camelCase).

**Sync functions accept context objects** (`PushContext`, `PullContext`) — no class dependencies. Sequential Google Sheets API calls are intentional (`no-await-in-loop` disabled). `js-yaml` used for YAML serialization (specific formatting: `lineWidth: -1`, `quotingType: '"'`). Property rows include hyperlinks for `master` column (relationship references). Pivot sections use Unicode separator rows (`══════ PIVOT: name ══════`). Pull creates backup in `./backups/aurora-schemas/` before writing.

## Origin file management

`catalyst generate` writes files and logs `[ORIGIN FILE CREATED] <path>` for each `.origin` produced. When a run produces one or more `.origin` files it resolves an **effective review mode**: `--review` forces the interactive walk-through, `--no-review` forces skip, and with neither flag it auto-detects — interactive when `process.stdout.isTTY` (a human terminal), skip otherwise (agents, CI, pipes). In **skip** mode it ends with the single closing line `N origin file(s) pending review. Run "catalyst origin list" to inspect or "catalyst origin review" for an interactive walk-through.` In **interactive** mode it runs the same walk-through as `catalyst origin review` over the files the run produced; if the user leaves any of them pending (e.g. chooses Finish early), the closing line is still printed with the residual count. A run that produces zero `.origin` files neither reviews nor logs a hint. `--review` and `--no-review` are mutually exclusive (oclif rejects passing both).

The companion topic `catalyst origin` (under `src/commands/origin/`) is the seam for managing `.origin` files post-generation:

- `catalyst origin list [<pathspec>] [--json]` — enumerate
- `catalyst origin diff [<pathspec>] [--json]` — unified diff via npm `diff` (no shell-out)
- `catalyst origin accept [<pathspec>]` — adopt the proposal (atomic rename)
- `catalyst origin reject [<pathspec>]` — keep the user's file
- `catalyst origin ignore [<pathspec>]` — keep user's + mark file as ignored on future regens
- `catalyst origin review` — interactive orchestrator (inquirer + optional VS Code diff)

Pathspec semantics across the five non-`review` commands: absent → recursive cwd; file (current or `.origin` path) → that single file; directory → recurse under it. No `--all` flag. All three mutating verbs are idempotent on missing `.origin` (silent `noop`, exit 0).

**Architecture:** Ports-and-adapters under `src/origin/`:

```
src/origin/domain/  ← pure, no UI imports
  origin-file.ts    discoverOrigins, toCurrentPath, toOriginPath, isOriginPath
  actions.ts        acceptOrigin, rejectOrigin, ignoreOrigin (ActionResult)
  diff.ts           unifiedDiff (uses npm `diff`, no subprocess)

src/origin/interactive/  ← shared review orchestration (inquirer + code --diff)
  review-session.ts runReviewSession, ReviewSessionIo, createDefaultReviewSessionIo
  review-mode.ts    resolveReviewMode (pure: flags + TTY → 'interactive' | 'skip')

src/commands/origin/  ← thin oclif command shells
  list.ts diff.ts accept.ts reject.ts ignore.ts review.ts
```

Both `catalyst origin review` and `catalyst generate`'s interactive mode delegate to the SAME `runReviewSession` (`src/origin/interactive/`), which calls the SAME domain functions as the five scriptable verbs. The walk-through's I/O (inquirer prompts, `code --diff`, log formatting) is injectable via `ReviewSessionIo` so the loop is unit-testable without real prompts. A behaviour change in `acceptOrigin` — or in the walk-through itself — propagates identically to the AI-facing verbs, the human-facing `origin review`, and `generate`'s interactive mode — single source of truth.

## Frontend module emission

Each aggregate module emits feature files under `src/templates/codegen/frontend/module/__module_name__/features/`. **The detailed contract — Spartan dialog conventions, m2m projection scenarios, widget dispatch table, column-width heuristics, FK auto-include rules, sticky pinning, sidebar icon aggregator, empty-list translation seeding, and all `displayField` scenarios — lives in `openspec/specs/frontend-module-generator/spec.md` (3402 lines).** This section captures only the present-state invariants and the cross-cutting gotchas a developer must know up-front.

**Emission matrix by `front.detailMode`:**

| `detailMode`      | `<mod>-form.component.ts` | `<mod>-detail.component.ts` | `<mod>-list.component.ts` |
|-------------------|----------------------------|------------------------------|-----------------------------|
| `view` (default)  | emitted (fields populated) | emitted (thin shell + `<au-<mod>-form/>`) | standalone list |
| `dialog`          | emitted (fields populated) | **NOT emitted** (skipped by `front.handler.ts::generateModuleFiles` via `excludedFiles`) | list + `<hlm-dialog>` + `<au-<mod>-form/>` via `dialog-frame.eta` |

`<mod>-form.component.ts` is emitted in every cell, except a view-mode module whose detail is read-only: `isReadOnlyDetail` (`property-filters.ts`) is true when `create`, `createBatch`, `update` and `updateById` are all excluded from the `ui` layer and `findById` is not. That module emits no form, a `<mod>/:id` route to a label/value detail with a Back button (`partials/form/read-only-detail.eta`), no `new`/`edit` route and no `NewResolver`, and a list whose row actions menu has a View item (`lucideEye`) that opens the detail. Existing modules never meet that combination, so their output is unchanged; the stored emission is `test/generator/handlers/__fixtures__/read-only-detail-baseline/`. Custom form bodies are reconciled via `.origin` on regen — the developer reviews `catalyst origin diff`, applies their custom hunk on top of the accepted template, and accepts.

**Form component contract** (signal-based, dumb leaf — owns FormGroup + validators + layout, NOT mutations/frame/buttons):

```typescript
readonly initial = input<T | null>(null);             // null = new, object = edit
readonly mode = input.required<'new' | 'edit'>();     // required — compile error if shell omits it (prevents clone-from-existing footgun)
readonly save = output<T>();                          // emitted on valid submit
readonly cancel = output<void>();                     // shell decides side-effect (router.back vs ctx.close)
submit(): void;                                       // public — invoked by the form's own (submit) handler; custom shells may call it via template-ref `#form`
```

The `<form>` element carries `id="<mod>-form"` (embed variant: `<mod>-form-embed`), `novalidate`, and `(submit)="$event.preventDefault(); submit()"` — so Enter inside any text control submits (browser implicit submission). Frame + buttons live in the shell's partial (`view-frame.eta` / `view-frame-tabbed.eta` for view mode, `dialog-frame.eta` for dialog mode). The Save button is `type="submit"` associated to the form via the HTML `form` attribute (valid across DOM boundaries), keeping its `[disabled]` gate (invalid / pristine / loading) authoritative for BOTH click and Enter; `#form` remains for the `[disabled]` binding, and `ctx.close()` handles dialog dismissal. Both sides of the id pairing resolve through `getFormHtmlId` (`src/generator/domain/form-id.ts`, `it.filters.getFormHtmlId`) — never hardcode the id in a template.

**Embedded-i18n forms only** (`isI18n` fields, `i18nStrategy` unset or `'embedded'`): the form (both `*-form.component.ts` and the `*-form-embed.component.ts` dialog variant) additionally exposes `readonly editLang = input<string>(environment.lang.base)`. Embedded stores the full per-locale map on the row (e.g. `labelI18n`) and the GraphQL contract exposes ONLY that map key, never the raw scalar — the form edits ONE locale slice at a time. Each `isI18n` control keeps its scalar name (e.g. `label`) but is initialized from `<field>Map[editLang()] ?? <field>Map[environment.lang.base] ?? <default>` — falling back to the base-language slice as an editable guide when the target locale is missing (mirrors the table-strategy guide UX), and `submit()` merges the edited value back into a copy of the original map keyed by `editLang()` (removing the key when emptied). An unbound `editLang` defaults to `environment.lang.base`. `i18nStrategy: 'table'` forms are unaffected — their scalar IS the contract, resolved server-side via `Content-Language`. Centralized predicate: `it.i18nEmbedded.isEmbeddedI18n(it.isI18n, it.i18nStrategy)` (`src/generator/domain/i18n-embedded.ts`).

**Update-by-id and embedded i18n (jsonb atomicity).** `Obj.diffAtomic(payload, entity)` compares each top-level key with deep equality and, when it differs, emits that key's COMPLETE value verbatim — no recursion, so a changed embedded `isI18n` map lands in `dataToUpdate` whole, unchanged locales included (see `HR-PERSISTENCE-001`, `blueprint/harness-rules/persistence-integrity.md`: an update payload is computed with `Obj.diffAtomic`, never `Obj.diff`). The update-by-id handler template still gates the i18n recompute per field on presence in the payload, but that recompute only DERIVES `searchText`/`translatedLocales` from the map already in `dataToUpdate` — it no longer needs to override the map field itself, because `diffAtomic` (not a hand-written escape hatch) is what makes the emitted value complete. `translatedLocales` is recomputed only when EVERY `isI18n` field of the row is present in the payload (AND-gated), same shape as the bulk update-many handler. `<mod>.columns.ts` resolves an embedded `isI18n` column's display value from the map (active UI lang → base lang → first translated locale) via a call to the shared runtime helper `resolveI18nValue` (hand-authored in the consumer's `@aurora/lib/resolve-i18n-value.ts`, NOT emitted by the CLI — the generator only emits the call, imported from the `@aurora` barrel), with `id` pointed at the derived `<field>I18nSearchText` column the backend actually search/filter/sorts against — never a dead `accessorKey` on the non-existent scalar. The SAME helper resolves a relation column (many-to-one/BelongsTo, HasOne nav, many-to-many) whose TARGET aggregate's displayField is itself embedded-i18n — resolved via `it.crossSchema.getTargetDisplayFieldInfo(modulePath)`, a single schema load per relation property whose branch actually emits a column (a HasOne nav carrying its own widget, for instance, triggers zero loads).

**"Delete translation" toolbar button (both `isI18n` strategies).** Visible only when `mode() === 'edit'` and the route `:langId` is present and non-base — identical gate for `table` and `embedded`. `table` (gated on `deleteById` not excluded) deletes the companion row via `shell.list.deleteById(id, { 'Content-Language': langId })`. `embedded` (gated on `updateById` not excluded, NEVER `deleteById` — there is no companion row) prunes the `:langId` key from every `isI18n` field's map read off `shell.initial()` and persists a partial payload via `shell.save({ id, ...prunedMaps }, 'edit')`, letting the update-by-id handler's `Obj.diffAtomic` delta emit the pruned map whole while the i18n recompute derives `searchText`/`translatedLocales` from it.

**Data access** — generated shells (both view and dialog) consume `useAggregateShell<T>({ listConfig, detailConfig })` from `@aurora/lib/` (hand-authored in `aurora-catalyst/frontend/src/@aurora/lib/use-aggregate-shell.ts`, NOT emitted by the CLI). Wraps `useGraphqlDetail` + `useGraphqlList`.

**Spartan dialog convention:** bind state as `[state]="open() ? 'open' : 'closed'"` (string, NOT boolean `[open]`); listen to `(closed)` (NOT `(close)`); content uses `<hlm-dialog-content *hlmDialogPortal="let ctx">` and `ctx.close()` dismisses.

**Relational dispatch — 8 widget types** map to partials in `src/templates/codegen/partials/relationships/`: `select` (<20 rows, `<au-select>`, which wraps Spartan's `<hlm-select>` and owns the clear button) / `multiple-select` (<20 rows, Spartan `<hlm-select-multiple>`), `search-select` / `multiple-search-select` (20–500 rows, `<au-search-select>` combobox sync), `async-search-select` / `async-multiple-search-select` (500+ rows, with debounced `searchChange`), `grid-select-element` (dialog table), `grid-select-multiple-elements` (manager pattern, `view` mode only — see below). Each adds a `<rel>Options: input<TargetAggregate[]>([])` to the form component, except `grid-select-element`: it takes the picker inputs `<rel>Data`, `<rel>Loading`, `<rel>Columns`, the output `<rel>StateChange` and `<rel>DisplayWith` instead, wired by the form owner (the detail shell in `view` mode, the list component in `dialog` mode); `grid-select-multiple-elements` adds nothing to the form, since it never reaches the form-body dispatch (see below). The `Option[]` adaptation is centralized in `@aurora/pipes/to-options.pipe.ts` and bound at the partial via `[options]="<rel>Options() | toOptions:'<displayFieldExpr>'"`.

**M2M write contract.** The three m2m widget variants (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`) each emit a FormControl `<singularName>Ids: string[]`. The denormalized read (`applications: Application[]`) is projected to normalized write inside the form's `effect()` — `graphql-codegen` types relations as `Maybe<Array<Maybe<T>>>`, so the projection MUST be null-safe at array AND element level (use `flatMap`, NOT `map+filter`, to satisfy Angular strict mode TS18047). Validators: `[Validators.required, arrayMinLengthValidator(1)]` when `nullable: false`, `[]` when `nullable: true`. `arrayMinLengthValidator` is hand-authored in `@aurora/validators/`, NOT codegen. The three widgets render identically in both `front.detailMode` values (`view` and `dialog`) — the schema's declared `widget.type` decides the widget, not the detail mode. The two search variants also emit `[selected]="initial()?.<rel> | toOptions:'<displayFieldTemplate>'"` right after `[options]` (many-to-many with a resolved display field only), so the component shows the labels of ids already in the record even when the option list lacks them; a scalar array that declares the widget has no relation objects and gets none.

**M2M list column.** `<mod>.columns.ts` emits one column per many-to-many relationship property, regardless of `front.detailMode` and regardless of the property's `widget.type` (including `grid-select-multiple-elements`), unless the property declares `widget.isListHidden: true` (`getGridFieldsProperties` drops it: no column, no `relation` entry). The column uses a null-guarded, joined `accessorFn` (`(row.<rel> ?? []).map((x) => x?.<targetDisplayField>).filter(Boolean).join(', ')`), a stable dot-path `id: '<rel>.<targetDisplayField>'` and `relation: { association: '<rel>' }`, `searchable`/`filterable`/`exportable: true`, and an explicit `header` — never `sortable` (the backend rejects ordering by a to-many relation, and `applySortHeaders` only synthesizes a header for `sortable` columns).

**`front.displayField` semantics.** Two shapes: identifier (e.g. `'email'`) or template (e.g. `'{code} - {name}'`). Default `'name'`. Helpers in `src/generator/domain/display-field.ts` (`getDisplayField`, `getDisplayFieldExpr`, `getDisplayFieldFirstIdentifier`) and reachable from templates via `it.filters.<name>`. Cross-schema FK resolution: `it.crossSchema.getTargetDisplayField(modulePath)` returns the first identifier. A template may hold one-hop relation path placeholders (`'{tenant.name} ({tin})'`): `schema-loader.ts` (`validateFrontBlock`) rejects an unknown or to-many relation, a template without a flat placeholder and, on `hasTenant: true`, a relation without `traversableInTenantScope: true`; `getDisplayFieldRelations` / `it.crossSchema.getTargetDisplayFieldRelations` derive the DSL `relations` node the option loaders, async search lists and relation filter sources send. A selector that labels its selected value from the record (`it.crossSchema.getLinkedLabelRelations`) has that value reloaded from the target by id with those relations by the emitted `with<Mod>LinkedLabels`, through the same loader as its options (`queryGet` sync, `queryPaginate` async and `grid-select-element`), merging by id so the linked ids never change (detail and i18n-new resolvers; the dialog-mode edit reloads the many-to-many ones and the `grid-select-element` one); the record's own `constraint.relations` never nests them. Single-field consumers (`getDisplayFieldFirstIdentifier`, `getDisplayFieldExpr`, FK column accessor) use the first flat placeholder.

**FK column auto-include.** For each many-to-one FK property not flagged `widget.isListHidden`, `<mod>.columns.ts` emits an additional column with dot-path id `<rel>.<targetDisplayField>` and `relation: { association: '<rel>' }`. The resolver/list-component derives `getRelationsNode(this.baseColumns)` and passes the resulting tree as the Aurora Query DSL `relations` node on every `paginate()`/`get()` query. The DSL builders (`buildSearchWhere`/`buildFilterWhere`/`buildSortOrder`) resolve a dot-path column id directly — a flat `{ field: { op } }` leaf for own columns, a nested `{ <rel>: { field: { op } } }` object for relation columns, and a dot-path string on `order[].field` — no bracketed/`$`-wrapped Sequelize translation step.

**Cells folder convention.** `aurora-catalyst/frontend/src/@aurora/components/data-table/` separates:

| Folder | Role |
|--------|------|
| `cells/` | Read-only data formatting/visualization (injected via `flexRenderComponent`, derive render from `CellContext`/`HeaderContext`, no side effects on table state). Examples: `BooleanCell`, `DateCell`, `EnumCell`; future `BadgeCell`, `CurrencyCell`. |
| `components/` | Table chrome and state-mutating interactions (`column-toggle`, `sort-button`, `table-pagination`, `table-search`, `table-export`, `table-filters`, `row-selection`, `head-selection`). |

**Cell reactivity rule (CRITICAL GOTCHA).** Cell components in `cells/` MUST expose values from `CellContext` via a getter (`get value()`), NOT via `computed(() => context.getValue())`. `injectFlexRenderContext()` returns a Proxy that delegates `.getValue()` to the directive's current props — but `getValue()` is a method, not a signal. `computed()` tracks no dependencies and caches forever; the cell never re-renders. Same rule applies to all future cells.

**Column width emission.** Every column carries explicit `size` (rigid) or `size + minSize` (elastic) so `<au-data-table>` triple-lock layout has stable widths. Without explicit values, TanStack injects `size: 150, minSize: 20`, collapsing every column to elastic-no-minimum and causing width jitter. Heuristic table lives in `src/generator/domain/column-width.ts`; reachable via `it.filters.getColumnSizingForProperty(property, options?)`.

**Sticky pinning.** Runtime-composed `select` column is emitted unconditionally and `actions` only when the aggregate has a row action (`hasRowActions`), both with `sticky: 'left'` (top-level property on `DataTableColumnDef<T>`, NOT `meta.sticky`).

**`front.dialogWidth`.** Controls the width of the create/edit dialog (`detailMode: dialog` only — inert in `view` mode, since no dialog is emitted there). Five named tokens — `sm | md | lg | xl | full` — each resolve to a definite, viewport-bounded Tailwind class of the shape `w-[min(<vw>,<cap>)]` via `getDialogWidthClass` (`src/generator/domain/dialog-width.ts`), reachable from templates as `it.filters.getDialogWidthClass(it.schema.front?.dialogWidth)`. Default `'md'` → `w-[min(92vw,42rem)]`. Named tokens (never raw CSS) are the guard rail: both operands of the `min()` formula are viewport- or absolute-defined, so the width can never become content-driven — the property that would let the dialog visibly resize as form contents change.

**Required indicator.** Form widgets (except `boolean-field`) emit `<label>` through the centralized partial `partials/form/field-label.eta`, which appends an aria-hidden asterisk when `property.nullable === false && property.type !== 'boolean'`. Host partials additionally emit `aria-required="true"` on the underlying control.

**Sidebar icon registration.** The codegen owns `<bcCamel>Icons` aggregator at `frontend/src/app/domains/admin/bounded-contexts/<bc>/<bc>-icons.providers.ts` (fully rewritten per regen). `catalyst generate` registers each project-owned bounded context (see "Ownership" under Packages) once in the developer-owned `frontend/src/app/project.composition.ts` (`registerBcRouteInProjectComposition`, `registerBcNavigationInProjectComposition`, `registerBcIconsInProjectComposition`: the route in `projectRoutes`, `...<bcCamel>Navigation` in `projectNavigation.navMain`, `...<bcCamel>Icons` in `projectNavigationIcons`) and on the backend in `backend/src/project.composition.ts` (`declareBackBoundedContextModuleInProjectComposition`, `registerBcInProjectDrizzle`, `registerModuleInProjectFieldSchemas`, and `resolveAndUpsertCrossBcRelations` for cross-BC relations); it never edits a generated composition file. Framework icons (sidebar chrome) stay inline in `nav-main.ts`; BC-specific icons MUST live in the aggregator. Code-writer methods live in `src/generator/engine/code-writer/code-writer.ts` (all idempotent AST upserts).

**Empty-list translation seeding.** Every `<mod>-list.component.ts` binds `[emptyMessage]="t('<bc>.<mod>.No<Plural>Found')"`. The `generateFrontTranslations` handler seeds that key with a language-aware default; manually edited values are NOT overwritten on regen.

**Routes.** Generated by a `ts-morph` codewriter, not by `.eta` templates. Target shape (view → `/` + `/new` + `/edit/:id`; dialog → only `/`) is the contract in `openspec/specs/frontend-module-generator/`.

**Disabled / mode-restricted widgets (present-state invariants):**

- **`grid-elements-manager`** — one-to-many child CRUD, `view` mode only. The detail shell renders one `<section hlmCard>` per widget, gated by `@if (mode() === 'edit')`, embedding the child's list-component with `mode="embed"` and a `parentFilter` on the child's FK (`__module_name__-detail.component.ts.eta:35` builds the metadata, `:463` includes `partials/relationships/grid-elements-manager.eta`). The form-body dispatch skips the field (`isFormFieldRenderable`, `property-filters.ts:624`). `validateGridElementsManagerTargets` (`front.handler.ts:285`, before any file is written) fails generation when the property has no `relationship.modulePath`, the child YAML cannot be loaded, or the child lacks `front.embedSupport: true` (`:655`) or `front.detailMode: dialog` (`:663`); the child must also declare a `many-to-one` back-reference to the parent (`cross-schema-resolver.ts:71`). On a parent with `front.detailMode: 'dialog'` it only emits `console.warn` (`:624`) and the widget is not generated, since dialog mode emits no detail shell.
- **`grid-select-multiple-elements`** ("GSME") — emits a working manager pattern (`linkedData`/`candidatesData`/`linkRequested`/`unlinkRequested`, orchestrated by `useRelationshipPivot<TLinked, TCandidate, TPivot>`) as a `<section hlmCard>` in the detail shell, `view` mode only (gated by `@if (mode() === 'edit')`) — the dispatch partial itself (`partials/relationships/grid-select-multiple-elements.eta`) stays a stub HTML comment, since the widget never renders through the form-body dispatch path in either mode. Declaring `widget.type: grid-select-multiple-elements` on an aggregate with `front.detailMode: 'dialog'` is a **generation error** (fail fast, before any file is written): dialog mode emits no detail shell, so there is no place to render the manager. The error names the offending `<bc>/<module>.<property>` and lists the two remedies — use one of the three m2m select widgets instead, or set `front.detailMode: 'view'`. The pivot's frontend data-access files (list-config/detail-config/graphql) are emitted only in `view` mode, for the same reason (`generateModulePivotFiles`).

**Key templates** live under `src/templates/codegen/`: form/detail/list components under `frontend/module/__module_name__/features/`; shared partials under `partials/form/` (`view-frame.eta`, `dialog-frame.eta`, `form-body.eta`, `field-label.eta`). Emission planner: `src/generator/handlers/front.handler.ts::generateModuleFiles`.

## Backend aggregation endpoints

The aggregation operations `count`, `sum`, `max`, and `min` emit a full `@api` layer — a GraphQL resolver, a REST controller (`POST <bc>/<module>/<op>`), and a `Query` field in the `.graphql` SDL — in addition to their `@app` handler/service. Emission is default-on and gated per-operation by `isAllowPath`, so listing an operation in an aggregate's `excludedOperations` suppresses the whole vertical (`@api` + `@app`). All four reuse `@Auth('<bc>.<module>.get')` (aggregations are reads; no dedicated permission is seeded).

`count` is field-agnostic (`<bc>Count<Module>(query, constraint): Int`); `sum`/`max`/`min` take a required `field: String!` and return `Float`. The `field`/`column` argument is at positional index 0 of `main(...)`, with the tenant `account: IamAccount` (from `@api/graphql`, when `hasTenant`) emitted AFTER it — the aggregation **services stay tenant-agnostic**; `account` is threaded only through the handler and the resolver/controller (`@TenantConstraint()` + `@CurrentAccount()`). Zero-row semantics pass through the repository: `count → 0`, `sum`/`max`/`min → null`.

The full contract (scenarios, argument order, exclusion) lives in `openspec/specs/backend-module-generator/spec.md`. **`sum`/`max`/`min` accept an arbitrary `field`** — hardening (a per-property aggregatable allowlist) is a pending follow-up, not yet enforced at codegen.

## Packages: manifest, lockfile and vendor-branch install

An installable package is declared by one hand-written manifest, `blueprint/packages/<package>.yaml`, validated by `src/generator/domain/package-manifest.ts` (`parsePackageManifests`). What belongs in a manifest and what does not (no hooks, no free text, no versions per package, no files inside another bounded context) is in `src/generator/domain/README.md`; the packager that publishes it is described in `scripts/packager/README.md`. The package catalog is the set of manifests; `PACKAGES` (`generator/domain/config.ts`) must name the same packages and halves (`package-manifest-catalog.test.ts`). Every manifest declares a `kind`: `framework` ships in the CLI tarball, `framework-solution` ships from its own private repository (`repository`) and never from the CLI; `PACKAGES` lists framework packages only. The kinds, the lifecycle of a solution and the procedure to leave a package the CLI no longer ships are in `README.md` (`# Package kinds and solutions`, `# Leave a package the CLI no longer ships`).

**Lockfile.** `aurora.lock.yaml` at the project root (`project-lockfile.ts`) holds the installed packages, `cliVersion`, the CLI version that rendered the tip of `aurora/scaffold`, and optionally `pipeline: <ci-platform>/<hosting-platform>`, the pipeline set the project installed (absent means none; the CLI never infers it from the files present), and `mobile: { id, name }`, the mobile application chosen with `catalyst new --mobile` (absent means none, also when a `mobile/` folder exists); there is no per-package version. An entry is a bare name for a package the CLI ships, or `{ name, source }` for a framework solution, where `source` is the git URL the project declares (the CLI names no repository itself). `ProjectLockfile.packages` is a list of `{ name, source? }`: read `.name` for the package name. `catalyst new` commits an empty lockfile. The CLI reads installed state only from it, never from folders.

**Framework solutions (`--from`).** `catalyst add <package> --from <url>` and every `catalyst add` / `catalyst upgrade` of a lockfile with `source` entries fetch each source (`fetchPackageSources`, `package-source-fetch.ts`): one shallow `git clone --depth 1 --branch <cliVersion> -- <url>` per entry with the developer's credentials, a tree that must carry exactly that package's manifest, before any git write. `renderProject` reads a fetched package from its clone (`packageRoots`) and writes its manifest to `blueprint/packages/<name>.yaml` of the rendering.

**Render and merge.** `catalyst add` and `catalyst upgrade` run one pipeline (`renderProject`, `render-project.ts`): the scaffold, each package's declared paths, the composition files, `package.json` of both halves, the navigation i18n fragments, the business-rules, manual, `CONTEXT.md`, `processes.yaml`, `actions.yaml`, module-definitions and agents sidecars, the files of the pipeline set the lockfile declares (`templates/pipeline/<ci>/<hosting>/`, none when it declares none; an unshipped set throws before any git write) and the lockfile, rendered into a temporary directory as a pure function of the templates, the package set and the CLI version. `commitAndMergeRendering` (`upgrade.handler.ts`) commits that tree on `aurora/scaffold` and runs `git merge --no-edit aurora/scaffold`; an unchanged render creates no commit. Git's three-way merge keeps developer edits and surfaces overlapping ones as conflicts.

| Command | Behaviour |
| --- | --- |
| `catalyst add <package>` | Resolves `requires` transitively against the lockfile, prints the plan without asking, renders the whole resulting set and merges it in one step. Refuses without `aurora.lock.yaml`, and when the running CLI differs from `cliVersion` (it names `catalyst upgrade`). A package already installed is a no-op. `--from <url>` (requires the package argument, which must not be one the CLI ships) fetches a framework solution at the tag `cliVersion` and locks it as `{ name, source }` |
| `catalyst upgrade` | Renders the scaffold plus the locked packages with the running CLI, fetching every `source` entry at the running version. Refuses without `aurora.lock.yaml`, and when the lockfile locks by bare name a package the CLI no longer ships |

`catalyst add` has no `--force`. To restore a pristine file: `git checkout aurora/scaffold -- <path>`. To undo: `git merge --abort` during a conflict, `git reset --hard ORIG_HEAD` after a completed merge.

**Post-merge steps** (`post-merge.handler.ts`) run only after a merge without conflict, because they live outside the branch: `pnpm install`, the `.env` keys with a declared value that `backend/.env` lacks (written only for the packages `add` installed, appended and never overwritten), `pnpm back:graphql:types` and `pnpm br:generate`. The banner then names `pnpm db:generate --name <package>` for each package whose backend changed, the required (`null`) `env` keys still missing and the tools SQL scripts the merge added. The CLI never generates or applies a schema migration. After a conflict it prints the steps without running them.

**Composition files.** Wiring is generated whole from the installed manifests, with the `@aurora-catalyst-generated` header, and the developer registers their own entries in one developer-owned file per stack that the generated files import and no render rewrites:

| Generated (`backend/src/`) | Developer-owned: `backend/src/project.composition.ts` |
| --- | --- |
| `app.module.ts`, `@bridges/bridges.module.ts`, `@config/drizzle/aurora-drizzle-schema.ts`, `@config/drizzle/aurora-field-schemas.ts` | `projectModules`, `projectBridges`, `projectDrizzleSchema`, `projectDrizzleRelations`, `projectFieldSchemas`, `projectMcpModules`, spread last |
| `@bridges/providers/index.ts`, `@config/bullmq/index.ts`, `@config/authentication/authentication.composition.ts` | none |

The frontend counterpart is `frontend/src/app/project.composition.ts` (`projectRoutes`, `projectNavigation`, `projectNavigationIcons`, `projectWidgetProviders`, `projectProviders`), imported by `routes.ts`, `navigation-data.ts`, `aurora-widget.providers.ts` and `aurora-port.providers.ts`. `routes.ts` puts `projectRoutes` first, before the scaffold's placeholder home route, so a project route can claim `/`; every other export is spread after the packages' entries. `catalyst new` writes both files empty (`EMPTY_PROJECT_COMPOSITION`, `src/generator/domain/project-composition.ts`); the monorepo's own copies, which register `fixture`, are not mirrored into the scaffold. `package.json` is the one composition file JSON cannot split: the render writes the scaffold's plus the manifests' pinned dependencies, and developer additions merge through git. A generated file stays editable; the developer-owned file removes the need to edit it. The authentication composition selects the JWT and permissions guards when `identity` is installed, otherwise the disabled guards and the anonymous and null local providers; `authentication.module.ts` stays a leaf (HR-MODGRAPH-001).

**Ownership.** `catalyst generate` reads the owner of each bounded context from `aurora.lock.yaml`, the shipped manifests and the project's own `blueprint/packages/*.yaml` (`loadPackageOwnedBoundedContexts`, `loadOwnershipManifests`, `src/generator/domain/bounded-context-ownership.ts`), offline; a CLI manifest wins on a name clash. It refuses without a lockfile, and when a locked package has a manifest in neither place, naming the package. The `blueprint/packages/<name>.yaml` of a framework solution is written by the render, never by hand. A bounded context a locked package ships (backend `@api`/`@app` roots, frontend `apps/<bc>` roots) is package-owned: `generate` registers nothing for it, except the field schema of an aggregate its manifest does not declare, and skips a cross-BC relation it owns with a log line naming the package. Any other bounded context is project-owned and registers in `project.composition.ts`, its cross-BC relations included: `projectCrossBcRelations`, a `defineRelationsPart` over `projectDrizzleSchema` plus each target bounded context's schema, and a per-owner override in `projectDrizzleRelations`. The cross-BC relations the manifests declare stay in the generated `aurora-drizzle-schema.ts`. The monorepo is a project like any other: it commits `aurora.lock.yaml` with every package, so its composition files are the generator's output for the full catalog.

**Sidecars and i18n.** A package ships, beside its template trees, the business rules of its bounded contexts (`templates/backend/business-rules/<bc>/*.md`), their manual (`templates/backend/manual/<bc>/`: the `<lang>/*.md` chapters and `media/`, plus at its root the bounded context's `CONTEXT.md`, `processes.yaml` and `actions.yaml` when they exist, `SIDECAR_ROOT_FILES` in `scripts/packager/lib/manual-sidecar.mjs`), the module definitions of those bounded contexts (`templates/backend/module-definitions/<bc>/*.module.yaml`, the top-level `blueprint/<bc>/*.module.yaml` byte-identical, never `.locks/`: `scripts/packager/lib/module-definitions-sidecar.mjs`), their agent definitions (`templates/backend/agents/<bc>/*.agent`: `scripts/packager/lib/agents-sidecar.mjs`) and `templates/frontend/navigation-i18n/<package>/{en,es}.json`, all built by the packager from the monorepo. Bounded contexts are selected by the `@api/<bc>` and `@app/<bc>` paths of the manifest, never by a rule's frontmatter. The render copies the sidecars into `blueprint/<bc>/{business-rules,manual,agents}/` of the rendering, except the manual's `CONTEXT.md`, `processes.yaml` and `actions.yaml`, which land in `blueprint/<bc>/` itself, as do the module definitions (`SIDECARS`, `render-project.ts`; `destination: '.'` is the bounded-context folder), so they reach the project through the merge like any package file, and `mergeNavigationI18n` (`handler-utils.ts`) adds the missing `navigation.<Key>` entries to `public/i18n/navigation/{lang}.json` without overwriting an existing value. The scaffold carries no business-rules index: `catalyst new` and the post-merge steps run `pnpm br:generate`, so the project's index lives in the working tree of `main`, outside the `aurora/scaffold` commit.

## MCP exposure

A module opts in to being read by an MCP client with the module-level `hasMcp: true` in its `*.module.yaml`. It is a literal boolean (`schema-loader.ts` fails the load naming the module otherwise) and the generator never sets it nor infers it from a related module. What the flag changes:

- **Field schema.** `buildFieldSchemaEntries` receives `hasMcp` through `FieldSchemaOwnerContext` and sets `description` on the aggregate's own scalar entries (the required many-to-many `<singular>Ids` sibling included); `partials/field-schema-scalar-entry.eta` renders it with `toSingleQuotedLiteral`. Relation entries, the i18n companion and the custom-field-value schema never carry one. A module without the flag renders byte-identical output, whatever descriptions its YAML holds.
- **Module entry.** The field-schema template also exports `<Aggregate>McpModule`, an untyped object `{ aggregateName, description, id: '<bc>/<module>', paginateOperation: '<bcCamel>Paginate<ModuleNamesPascal>', permission: '<bcCamel>.<moduleCamel>.get' }` (`@app` cannot import a type from `@aurora`; the consumer types it structurally).
- **Guard.** `validateMcpRequiresPaginate` (`back.handler.ts`, first steps of `generateBackModule`) aborts before any write when a flagged module excludes `paginate` from the api or the app layer.
- **Registration.** `CodeWriter.registerModuleInProjectFieldSchemas` upserts `<Aggregate>McpModule` (and its import from the module's `domain` barrel) in `projectMcpModules` of the developer-owned `project.composition.ts`, and removes both when the flag is dropped. A flagged module meeting a composition without `projectMcpModules` fails naming it; an unflagged one leaves such a file untouched. The generated `aurora-field-schemas.ts` exports `auroraMcpModules` beside `auroraFieldSchemas`: the entries of the flagged package modules, then `...projectMcpModules`. A package module is flagged by its own module YAML: `renderProject` reads `hasMcp` from the YAMLs it copied into `blueprint/<bc>/` (`isModuleMcpExposed`, `schema-loader.ts`) and hands the `<bc>/<module>` set to `generateBackendComposition`, so the writer stays pure and the manifest carries no flag.

`description?` on `FieldSchemaScalar` lives in `packages/core-back` (no type handler reads it); the MCP server reads it at runtime. Tests: `test/codegen/backend/mcp-field-schema.test.ts`, `test/generator/handlers/back-handler-mcp-paginate-guard.test.ts`, `test/generator/engine/code-writer/code-writer-mcp-modules-registry.test.ts`, `test/generator/domain/backend-composition-mcp.test.ts`.

## Scaffold dotfiles

`npm pack` always drops `.gitignore` and `.npmrc` from a tarball, whatever `package.json#files` says. The scaffold mirror therefore stores them as `gitignore` and `npmrc` (`templates/monorepo/{gitignore,npmrc}`, `templates/backend/application/gitignore`, `templates/frontend/application/gitignore`). The packager writes them through one table, `SCAFFOLD_DOTFILES` in `scripts/packager/lib/scaffold-dotfiles.mjs`; `copyDirRecursive` (`src/generator/handlers/handler-utils.ts`) restores the dot on copy through the same two entries, for `catalyst new` and `catalyst add` alike. Keep both tables equal; never add the dotted names back to the mirror.

## CI/CD

Testing runs via `.github/workflows/cli-tests.yml` (root of the monorepo), path-filtered on `packages/cli/**`: `pnpm --dir packages/cli install --frozen-lockfile` then `pnpm cli:test` (mocha), plus `test:peer-singleton` and `test:bump-version`. `.github/workflows/cli-template-drift-check.yml` separately guards that the committed scaffold mirror (`src/templates/{backend,frontend,mobile,monorepo}`) matches what `scripts/packager/` would emit from the monorepo's current `backend/`/`frontend`/`mobile`/root; it also runs on a PR that changes only a `blueprint/*/*.module.yaml` or a `blueprint/*/agents/*.agent`, because those files feed the module-definitions and agents sidecars. Fresh does not mean it builds: `.github/workflows/scaffold-build-check.yml` builds the CLI from the PR, packs it (`npm pack`) and installs the tarball under `$RUNNER_TEMP` like a user would, runs `catalyst new` from that install outside the repository, asserts the scaffold dotfiles exist and compiles the backend (`nest build`, then loads the compiled module graph), then runs `catalyst add identity` and compiles both stacks, then `catalyst add reporting` and compiles both stacks again, then `catalyst add dashboard` and compiles both stacks again, then `catalyst add queue-manager`, `common`, `storage-account`, `automation`, `fiscal`, `sap-integration` and `mcp` in that order (each requires the previous ones), compiling the backend, loading its module graph and, for every package with a frontend half, compiling the frontend after each one (`storage-account` and `mcp` have none). Last, it installs the framework solution `business-partner-portal`, which the tarball does not ship: it publishes the solution tree from the monorepo with the packager under `$RUNNER_TEMP`, turns it into a local git repository tagged with the CLI version and runs `catalyst add business-partner-portal --from file://<that repository>`, then compiles both stacks and loads the graph, with no credential for the private repository. A second job, `mobile`, creates a project with `--mobile`, adds `identity`, builds and tests `mobile/` and checks that `catalyst upgrade` keeps it. The workflow runs on PRs that touch `scripts/packager/**`, the sources of the mobile template (`mobile/**`, `scripts/theme/**`, `scripts/mobile-dev.ts` and the shared root files), the `business-partner-portal` manifest and the sources it declares, or what `new` and `add` read (`templates/{backend,frontend,mobile,monorepo}`, `commands/{new,add,upgrade}`, `generator/**`), needs no database or secret, and installs the scaffold from npm (it carries no `pnpm-lock.yaml`).

Publishing is manual, through the monorepo's shared release orchestration: `pnpm release:cli` from the root (`scripts/release-cli.ts` → `scripts/release-helpers.ts`) runs build → test → version bump → commit → tag (`catalyst-cli-vX.Y.Z`) → `pnpm publish` (OTP prompt) → push, then one extra step per `framework-solution` manifest: clone its `repository`, replace the content with `publishPackage({ solutionRoot })`, commit, tag with the CLI version and push (details in `scripts/packager/README.md`, "Releasing framework solutions"). See `openspec/changes/consolidate-cli-into-monorepo/design.md` (D2/D3) for why this replaced the package's own CI-driven release (retired: no automatic release-on-push, no CI publish token) — once archived, that decision record moves to `openspec/changes/archive/`.

This package has its own `.claude/skills/`, holding the skills whose scope is the generator itself (`eta-templating`). They are discovered lazily: they enter an agent's context the first time it reads a file under `packages/cli/`. Everything stack-agnostic still comes from the monorepo root's `.claude/skills/` — notably `catalyst-cli`, which covers CONSUMING the CLI, while `eta-templating` covers authoring its codegen templates.

<!-- catalyst-ai:skills-index -->
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/eta-templating:{SKILL.md}
<!-- /catalyst-ai:skills-index -->
