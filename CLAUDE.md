# Aurora Catalyst CLI Project

aurora-catalyst is a TypeScript CLI application built on the [oclif](https://oclif.io/) framework. It runs as an ES module on Node.js >= 18 and is published to npm as `aurora-catalyst-cli` with the binary name `catalyst`.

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

## Common Commands

Package manager: **pnpm** (pinned via `packageManager` in `package.json`). Enable once with `corepack enable`.

| Task              | Command                                                             |
| ----------------- | ------------------------------------------------------------------- |
| Install deps      | `pnpm install` (use `--frozen-lockfile` in CI)                      |
| Build             | `pnpm build` (cleans `dist/` then compiles with `tsc`)              |
| Test              | `pnpm test` (Mocha + Chai, also runs lint via `posttest`)           |
| Run single test   | `pnpm exec mocha --forbid-only "test/commands/hello/index.test.ts"` |
| Lint              | `pnpm lint` (ESLint with oclif + prettier configs)                  |
| Run CLI (dev)     | `./bin/dev.js <command>` (uses ts-node, no build needed)            |
| Run CLI (prod)    | `./bin/run.js <command>` (requires build first)                     |
| Generate manifest | `pnpm prepack` (creates oclif.manifest.json + updates README)       |

## Architecture

**oclif command pattern:** Commands live in `src/commands/` as classes extending `Command`. Directory nesting creates command topics — e.g., `src/commands/hello/world.ts` maps to `aurora hello world`. The topic separator is a space.

**Key oclif conventions:**

- Each command file exports a default class with `static args`, `static flags`, and an async `run()` method
- Commands are auto-discovered from the `dist/commands/` directory (configured in `package.json` under `oclif.commands`)
- Built-in plugins: `@oclif/plugin-help` (help command) and `@oclif/plugin-plugins` (dynamic plugin management)

**Module system:** The project uses ES modules (`"type": "module"` in package.json, `"module": "Node16"` in tsconfig). Use `import`/`export` syntax, not `require`.

**Test structure:** Tests mirror the command directory structure under `test/commands/`. Tests use oclif's `runCommand` helper from `@oclif/test` and Chai `expect` assertions.

## Provision Module (Ports & Adapters)

The `provision` command automates Aurora project infrastructure setup: DNS on IONOS, hosting on Plesk, CI/CD secrets on GitHub. It supports multi-environment configs.

**Command:** `aurora provision [--env dev] [--target back]` — supports `--env` and `--target` flags.

**Architecture:** Hexagonal / Ports & Adapters pattern under `src/deploy/`:

```
src/deploy/
  domain/       model.ts (value objects), config.ts (YAML loader), credentials.ts (env vars), plan-builder.ts (env/target resolution), plan-resolver.ts (file-based secrets)
  ports/        dns.port.ts, hosting.port.ts, cicd.port.ts, ssh.port.ts, logger.port.ts
  adapters/     ionos-dns, plesk-hosting, github-cicd, ssh-keygen, cli-logger
  services/     deploy.service.ts (orchestration using only ports)
  factories/    adapter.factory.ts (composition root, wires adapters to ports)
```

**Key design decisions:**

- Business logic (DeployService) depends only on port interfaces, never on adapters directly
- To swap providers (e.g., Cloudflare DNS instead of IONOS), add a new adapter and update the factory
- Passwords are passed as CLI flags or env vars (no interactive prompts) for CI/CD compatibility
- LoggerPort allows injecting a silent logger in tests or routing progress to a UI

**Configuration:** Projects provide an `aurora.yaml` (see `aurora.example.yaml`) with an `environments:` block containing at least one named environment (`dev`, `qa`, `prod`, etc.). Each env can override the global `server:` and define `back:` / `front:` targets. For single-environment projects, just define one environment (e.g., `prod`).

Credentials come from env vars: `IONOS_API_KEY`, `PLESK_API_KEY`, `PLESK_HOST`, `PLESK_SSH_KEY` (optional, path to SSH private key).

**Provision flags:** `--config` (`-c`), `--env` (filter environment), `--target` (filter back/front), `--ftp-password` (env: `FTP_PASSWORD`), `--db-password` (required if any target has a database, env: `DB_PASSWORD`), `--plesk-ssh-user` (env: `PLESK_SSH_USER`, default: `root`), `--skip-dns`, `--skip-hosting`, `--skip-cicd`.

**CI/CD secrets/variables per target:** Always prefixed with `ENV_TARGET_` (e.g., `PROD_BACK_SSH_PRIVATE_KEY`).

- **Back secrets:** `SSH_PRIVATE_KEY`, `FTP_USERNAME`, `OAUTH_PRIVATE_KEY`, `OAUTH_PUBLIC_KEY`, `DOT_ENV`, `SOPS_AGE_SECRET_KEY`
- **Back variables:** `SERVER_HOST`, `VHOST_PATH`, `DOT_ENV_ENC`
- **Front secrets:** `SSH_PRIVATE_KEY`, `FTP_USERNAME`
- **Front variables:** `SERVER_HOST`, `VHOST_PATH`, `ENV_CONFIGURATION` (defaults to env name, overridable via `env_configuration` in YAML)

**File-based secret resolution (plan-resolver.ts):**

- OAuth keys: read from `{dir}/oauth-private.key` and `oauth-public.key`, auto-generated if missing
- DOT_ENV: read from `{dir}/{dot_env_enc}` (default `.env.{env}.enc`)
- SOPS_AGE_SECRET_KEY: from `SOPS_AGE_SECRET_KEY` env var

**YAML target fields:** `dir` (default: `backend`/`frontend`), `dot_env_enc` (default: `.env.{env}.enc`), `env_configuration` (front only, defaults to env name).

**Plesk Node.js setup:** `enable` and `set-version` use the Plesk XML API (no SSH needed). The app-root defaults to `/httpdocs` and the startup-file is auto-detected from `package.json` `main` field.

**SSH access to Plesk servers:** The provision adapter uses SSH for installing the deploy key on the server. Set `PLESK_SSH_KEY` in `.env` with the path to the private key (e.g., `~/.ssh/sXX.beopen.cloud`). Each new machine needs a key generated and copied to the server. See README.md for setup instructions.

## Deploy Module (Pipeline Trigger)

The `deploy` command triggers CI/CD pipelines by pushing source branches to `environments/{env}`. GitHub Actions workflows are configured to run on `push` to `environments/**`.

**Command:** `aurora deploy [--env dev] [--dry-run]`

**Flags:** `--config` (`-c`), `--env` (filter environment), `--dry-run` (show commands without executing).

**Configuration:** Each environment in `aurora.yaml` has an optional `source` field (default: `'main'`) that specifies which branch to push. Example: `source: qa` pushes `qa` to `environments/prod`.

**Domain logic:** `src/deploy/domain/trigger.ts` — `triggerDeploy()` runs `git push origin {source}:environments/{env}`. Accepts injectable `GitRunner` for testing (follows `sops.ts` pattern).

**No `--target` flag** (the workflow filters by path changes). **No `--force` flag** (too dangerous for a deploy trigger).

## Env Module (SOPS)

The `env` topic provides encrypt/decrypt commands for `.env.{env}` files using SOPS (age).

**Commands:**

- `aurora env encrypt [--env dev]` — encrypts `.env.{env}` → `.env.{env}.enc`
- `aurora env decrypt [--env prod]` — decrypts `.env.{env}.enc` → `.env.{env}`

**Flags:** `--config` (`-c`), `--env` (filter environment), `--key-file` (default: `.keys/age.txt`, env: `SOPS_AGE_KEY_FILE`).

**Domain logic:** `src/deploy/domain/sops.ts` — `resolveSopsFiles()` resolves input/output paths, `executeSops()` runs sops with age key file. Accepts injectable `runner` for testing.

## Sheets Module (Google Sheets Sync)

The `sheets` topic provides bidirectional sync between Aurora YAML schemas (`./cliter/{bc}/*.aurora.yaml`) and Google Sheets. Each bounded context maps to a spreadsheet.

**Commands:**

- `aurora sheets push [--bc iam] [--all] [--dry-run]` — Push YAML schemas to Google Sheets
- `aurora sheets pull [--bc iam] [--all] [--no-backup]` — Pull from Sheets back to YAML
- `aurora sheets diff [--bc iam] [--all] [--summary]` — Compare YAML vs Sheet
- `aurora sheets validate [--bc iam]` — Test connection and list modules
- `aurora sheets list` — List configured bounded contexts

**Common flags:** `--config` (`-c`), `--bc` (bounded context name), `--all` (all BCs). Without `--bc` or `--all`, commands prompt interactively via `@inquirer/select`.

**Architecture:** Under `src/sheets/`:

```
src/sheets/
  domain/       types.ts (AuroraSchema, AuroraProperty, constants), auth.ts (Google Sheets API init)
  transformers/ property-transformer.ts, relationship-transformer.ts, pivot-transformer.ts
  validators/   schema-validator.ts
  sync/         yaml-to-sheet.ts (push), sheet-to-yaml.ts (pull), diff-engine.ts
```

**Authentication:** Base64-encoded Google service account JSON in `GOOGLE_SERVICE_ACCOUNT` env var. The `auth.ts` module decodes it and initializes `googleapis` with `sheets` scope.

**Configuration:** Optional `sheets:` section in `aurora.yaml`:

```yaml
sheets:
  bounded_contexts:
    iam:
      spreadsheet_id: 'SPREADSHEET_ID'
      description: 'Identity and Access Management'
```

Parsed in `config.ts` as `SheetsConfig` with `boundedContexts` (camelCase). Each BC has `spreadsheetId` and optional `description`.

**Push flow (yaml-to-sheet.ts):** Loads `*.aurora.yaml` from `./cliter/{bc}/`, validates schemas, ensures module sheets exist (duplicates TEMPLATE if available), writes property rows with hyperlinks (internal `#gid=` and cross-BC external URLs), updates MODULES index sheet, reorders sheets.

**Pull flow (sheet-to-yaml.ts):** Reads all module sheets (excludes MODULES/TEMPLATE/DATA), converts rows to `AuroraSchema`, merges with existing YAML (preserves descriptions, enum arrays), creates backup in `./backups/aurora-schemas/` before writing.

**Key design decisions:**

- Sync functions accept context objects (`PushContext`, `PullContext`) — no class dependencies
- Sequential Google Sheets API calls are intentional (`no-await-in-loop` disabled)
- `js-yaml` used for YAML serialization (specific formatting: `lineWidth: -1`, `quotingType: '"'`)
- Property rows include hyperlinks for `master` column (relationship references)
- Pivot sections use Unicode separator rows (`══════ PIVOT: name ══════`)

## Preservation Regions

Generated files can declare **preservation regions** — bodies that survive regeneration so users (and AI) can customize HTML forms without losing their changes each time the CLI runs.

**Marker format (HTML only, scope v1):**

```html
<!-- #region AURORA:FORM-FIELDS-START -->
...custom body...
<!-- #endregion AURORA:FORM-FIELDS-END -->
```

The marker is also recognized inside HTML template strings embedded in `.ts` (e.g. `@Component({ template: \`...\` })`). Other delimiters (`/* */` for TS/JS/CSS, `#` for GraphQL/YAML) are out of scope and can be added later without architectural changes.

**Name grammar:** `[A-Z][A-Z0-9]*(-[A-Z0-9]+)*`. Uppercase letters and digits, dashes only between non-empty groups. Lowercase, underscores, double dashes, and names starting or ending with a dash are rejected.

**Per-region hash semantics** (decided at regeneration time):

- If the body hash in disk matches the hash saved in the lockfile → user did NOT modify → template body is written (improvements propagate).
- If it does NOT match → user modified → body is preserved byte-for-byte from disk.
- If the lockfile has no `regions` field (legacy `0.0.1`) → fallback: preserve all bodies.

**Lockfile version:** `LOCK_JSON_VERSION = '0.1.0'`. Legacy `0.0.1` lockfiles still validate files without regions (same hash). Bodies are hashed after normalization (`\r\n` → `\n`, trim trailing whitespace) to avoid false positives from editor noise.

**Constraints:**

- Nested regions are NOT supported — parser fails with line number.
- Multi-line markers are NOT recognized (must fit on a single line).
- Renaming a region in the template is a DISRUPTIVE operation (the old region is reported as `[REGION DROPPED]`; the user loses its body unless they recover from git). Template authors should document renames in changelogs.
- Ignored files (`FILE_TAGS.ignoredFile/...`) skip the merge pipeline entirely — the sentinel check uses plain `sha1`, not region-aware.

**CLI logs (consistent with existing `[FILE OVERWRITE]` etc.):**

- `[REGION UPDATED] <file>: <name>` — template body propagated (only with `--verbose`).
- `[REGION PRESERVED] <file>: <name>` — user body kept (only with `--verbose`).
- `[REGION DROPPED] <file>: <name>` — template dropped the region, body lost (ALWAYS visible).

**Key files:** `src/generator/engine/lock-file.ts` (functions: `extractPreservationRegions`, `stripPreservationRegions`, `sha1WithPreservation`, `normalizeRegionBody`, `hashRegionBodies`, `mergePreservationRegions`) and `src/generator/engine/file-writer.ts` (wires merge + per-region hashes into write/`.origin` flow).

## CI/CD

GitHub Actions workflows handle testing (matrix: Ubuntu/Windows, multiple Node versions), automatic release creation on push to main (with version checking), and npm publishing on GitHub release.

<!-- SKILLS-INDEX-START -->
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/commit:{SKILL.md}|skills/commit-pr:{SKILL.md}|skills/conventional-commits:{SKILL.md}|skills/eta-templating:{SKILL.md}|skills/hbs-to-eta:{SKILL.md}|skills/openspec-apply-change:{SKILL.md}|skills/openspec-archive-change:{SKILL.md}|skills/openspec-explore:{SKILL.md}|skills/openspec-propose:{SKILL.md}|skills/prettier:{SKILL.md}|skills/skill-creator:{SKILL.md,SKILL-TEMPLATE.md}|commands:{apply.md,archive.md,explore.md,propose.md}
<!-- SKILLS-INDEX-END -->
