---
name: aurora-cli
description: >
  Run Aurora CLI commands: generate/regenerate modules, add packages, create
  projects, provision infrastructure, deploy, manage env files, sync schemas
  with Google Sheets, generate keys and pipelines. Trigger: When user asks
  about aurora commands, regenerate code, provision, deploy, sync sheets, etc.
license: MIT
metadata:
  author: aurora
  version: '2.0'
  auto_invoke: >
    Regenerating modules, adding packages, Aurora CLI operations, provision,
    deploy, env encrypt/decrypt, sheets sync, google sheets, push schemas,
    pull schemas, spreadsheet sync, generate keys, pipeline
---

## When to Use

- User asks to "regenerate", "load", or "generate" a module
- User wants to add a package (oauth, auditing, etc.)
- User needs to create a new Aurora project
- After YAML schema changes that require code regeneration
- User mentions "aurora cli" or "aurora load"
- User wants to provision infrastructure (DNS, hosting, CI/CD)
- User wants to deploy to an environment
- User needs to encrypt/decrypt `.env` files (SOPS)
- User wants to sync YAML schemas with Google Sheets (push/pull/diff)
- User needs to generate RSA keys or CI/CD pipelines

---

## Command Reference

| Topic      | Command                  | Description                         |
| ---------- | ------------------------ | ----------------------------------- |
| Codegen    | `aurora new <scope> <n>` | Create new Aurora project           |
| Codegen    | `aurora add <scope> <p>` | Add package to existing project     |
| Codegen    | `aurora load <scope> …`  | Generate code from YAML definitions |
| Infra      | `aurora provision`       | Provision DNS + Hosting + CI/CD     |
| Infra      | `aurora deploy`          | Trigger deployment pipeline         |
| Infra      | `aurora pipeline`        | Generate deploy workflow file       |
| Infra      | `aurora keys`            | Generate RSA key pair               |
| Env        | `aurora env encrypt`     | Encrypt .env files (SOPS/age)       |
| Env        | `aurora env decrypt`     | Decrypt .env files (SOPS/age)       |
| Sheets     | `aurora sheets push`     | Push YAML schemas to Google Sheets  |
| Sheets     | `aurora sheets pull`     | Pull from Google Sheets to YAML     |
| Sheets     | `aurora sheets diff`     | Compare YAML vs Google Sheets       |
| Sheets     | `aurora sheets validate` | Validate Sheets connection          |
| Sheets     | `aurora sheets list`     | List configured bounded contexts    |

---

## Critical Patterns

### CRITICAL: Always use `-ft` for schema changes

**When regenerating a module after YAML schema changes, ALWAYS use `-ft`
flags.** Without `-ft`, existing files are not overwritten and tests are not
regenerated, causing the generated code to be out of sync with the schema.

```bash
# ✅ CORRECT - Always use after schema changes
aurora load back module -n=<bc>/<module> -ft

# ❌ INCORRECT - Files won't be updated, tests won't regenerate
aurora load back module -n=<bc>/<module>
```

### Hash Protection System

Aurora tracks file modifications via hash. Files with custom changes are
**protected by default**:

- Without `-f`: Modified files are preserved
- With `-f`: All files are overwritten (use with caution)

### Handling `.origin` files after regeneration

When Aurora detects manually modified files, it creates `.origin.ts` (and
`.origin.html` for front) instead of overwriting. **See the `aurora-origin-merge`
skill** for the complete workflow: non-interactive execution, merge rules by file
type, and conflict resolution.

---

## Codegen Commands

### `aurora load` — Generate code from YAML

```bash
aurora load <scope> <element> --name=<bc/module> [FLAGS]
```

| Argument  | Values         | Description                    |
| --------- | -------------- | ------------------------------ |
| `scope`   | `back`, `front`| Backend or frontend            |
| `element` | `module`       | Element to generate            |

| Flag                    | Description                                |
| ----------------------- | ------------------------------------------ |
| `-n, --name` (required) | Bounded context and module (e.g. `iam/account`) |
| `-f, --force`           | Overwrite existing files (even modified)    |
| `-t, --tests`           | Generate e2e test files                    |
| `-g, --noGraphQLTypes`  | Skip GraphQL type generation               |
| `--noReview`            | Skip interactive origin file review        |
| `-w, --overwriteInterface` | Overwrite front-end interfaces          |
| `--target`              | Output subdirectory (default: backend/frontend) |
| `-v, --verbose`         | Show detailed output                       |

```bash
aurora load back module -n=iam/account -ft
aurora load front module -n=iam/account -fw
aurora load back module -n=iam/account --target=api
```

### `aurora add` — Add package

```bash
aurora add <scope> <package> [FLAGS]
```

| Flag          | Description               |
| ------------- | ------------------------- |
| `-f, --force` | Overwrite existing files  |
| `-v, --verbose` | Show detailed output    |

```bash
aurora add back o-auth
aurora add front settings
aurora add back   # Shows available packages
```

### `aurora new` — Create project

```bash
aurora new <scope> <name> [FLAGS]
```

| Flag          | Description               |
| ------------- | ------------------------- |
| `-f, --force` | Overwrite existing files  |
| `-v, --verbose` | Show detailed output    |

```bash
aurora new back my-app
aurora new front my-dashboard
```

### Available Packages

**Backend** (`aurora add back <package>`):

| Package              | Description                        |
| -------------------- | ---------------------------------- |
| `auditing`           | HTTP communication and side effects|
| `common`             | Countries, langs, attachments      |
| `iam`                | Identity and Access Management     |
| `mcp`                | Model Context Protocol             |
| `message`            | Inbox, outbox, messaging           |
| `ms-email`           | Microsoft Email integration        |
| `ms-entra-id`        | Microsoft Entra ID authentication  |
| `o-auth`             | OAuth clients, tokens, scopes      |
| `queue-manager`      | Queue management system            |
| `storage-account`    | Storage account functionality      |
| `storage-account-azure` | Azure Storage Account           |
| `support`            | Support/ticketing system           |
| `tools`              | Developer tools                    |
| `whatsapp`           | WhatsApp integration               |

**Frontend** (`aurora add front <package>`):

| Package            | Description                          |
| ------------------ | ------------------------------------ |
| `auditing`         | HTTP communication and side effects  |
| `common`           | Countries, langs, attachments        |
| `iam`              | Identity and Access Management       |
| `message`          | Inbox, outbox, messaging             |
| `o-auth`           | OAuth clients, tokens, scopes        |
| `queue-manager`    | Queue management                     |
| `screen-recording` | Screen recording functionality       |
| `search-engine`    | Search engine UI                     |
| `settings`         | Settings/preferences                 |
| `support`          | Support/ticketing                    |
| `tools`            | Developer tools                      |

### Generated File Structure

**Backend** (`aurora load back module`):

```
src/@api/<bc>/<module>/controllers/
src/@api/<bc>/<module>/dto/
src/@api/<bc>/<module>/handlers/
src/@api/<bc>/<module>/resolvers/
src/@app/<bc>/<module>/application/
src/@app/<bc>/<module>/domain/
src/@app/<bc>/<module>/infrastructure/
```

**Frontend** (`aurora load front module`):

```
src/app/modules/admin/apps/<bc>/<module>/
├── <module>.columns-config.ts     # Grid column configuration
├── <module>.graphql.ts            # GraphQL queries/mutations
├── <module>.routes.ts             # Angular routes
├── <module>.service.ts            # Service with GraphQL operations
├── <module>.types.ts              # TypeScript interfaces
├── <module>-detail.component.ts   # Detail/edit form component
├── <module>-detail.component.html # Detail template
├── <module>-list.component.ts     # List/grid component
└── <module>-list.component.html   # List template
```

---

## Infrastructure Commands

### `aurora provision` — Provision infrastructure

Sets up DNS (IONOS), hosting (Plesk), and CI/CD secrets (GitHub) for all
environments defined in `aurora.yaml`.

```bash
aurora provision [FLAGS]
```

| Flag               | Description                                  | Env var            |
| ------------------ | -------------------------------------------- | ------------------ |
| `-c, --config`     | Path to aurora.yaml (default: `./aurora.yaml`) |                  |
| `--env`            | Filter by environment (dev, qa, prod)        |                    |
| `--target`         | Filter by target (back, front)               |                    |
| `--ftp-password`   | Global FTP password                          | `FTP_PASSWORD`     |
| `--db-password`    | DB password (required if target has DB)      | `DB_PASSWORD`      |
| `--plesk-ssh-user` | SSH user for Plesk (default: root)           | `PLESK_SSH_USER`   |
| `--skip-dns`       | Skip DNS record creation                     |                    |
| `--skip-hosting`   | Skip Plesk hosting setup                     |                    |
| `--skip-cicd`      | Skip CI/CD secrets/variables                 |                    |
| `--skip-ssh`       | Skip SSH key generation                      |                    |

```bash
aurora provision --ftp-password s3cret
aurora provision --env dev --target back
aurora provision --skip-dns --skip-cicd
```

**Required env vars:** `IONOS_API_KEY`, `PLESK_API_KEY`, `PLESK_HOST`,
`PLESK_SSH_KEY` (optional, path to SSH private key).

### `aurora deploy` — Trigger deployment

Pushes source branch to `environments/{env}` to trigger GitHub Actions.

```bash
aurora deploy [FLAGS]
```

| Flag           | Description                                  |
| -------------- | -------------------------------------------- |
| `-c, --config` | Path to aurora.yaml (default: `./aurora.yaml`) |
| `--env`        | Deploy only this environment                 |
| `--dry-run`    | Show what would be pushed                    |

```bash
aurora deploy --env dev
aurora deploy --dry-run
```

### `aurora pipeline` — Generate deploy workflow

Interactive command that generates `.github/workflows/deploy.yml`.

```bash
aurora pipeline [--force]
```

### `aurora keys` — Generate RSA key pair

Generates `oauth-private.key` and `oauth-public.key` (RSA 2048-bit).

```bash
aurora keys [--out ./keys]
```

---

## Env Commands (SOPS/age)

### `aurora env encrypt` / `aurora env decrypt`

Encrypt/decrypt `.env.{env}` files using SOPS with age keys.

```bash
aurora env encrypt [FLAGS]
aurora env decrypt [FLAGS]
```

| Flag           | Description                                    | Env var              |
| -------------- | ---------------------------------------------- | -------------------- |
| `-c, --config` | Path to aurora.yaml (default: `./aurora.yaml`)   |                    |
| `--env`        | Filter by environment                          |                      |
| `--key-file`   | Path to age key file (default: `.keys/age.txt`) | `SOPS_AGE_KEY_FILE` |

```bash
aurora env encrypt --env dev
aurora env decrypt --env prod
aurora env decrypt --key-file .keys/custom.txt
```

**Flow:** `.env.{env}` ↔ `.env.{env}.enc`

---

## Sheets Commands (Google Sheets Sync)

Bidirectional sync between Aurora YAML schemas (`./cliter/{bc}/*.aurora.yaml`)
and Google Sheets. Each bounded context maps to a spreadsheet.

**Authentication:** `GOOGLE_SERVICE_ACCOUNT` env var (base64-encoded service
account JSON).

**Configuration in `aurora.yaml`:**

```yaml
sheets:
  bounded_contexts:
    iam:
      spreadsheet_id: 'SPREADSHEET_ID'
      description: 'Identity and Access Management'
```

### `aurora sheets push` — Push YAML to Sheets

```bash
aurora sheets push [FLAGS]
```

| Flag           | Description                                  |
| -------------- | -------------------------------------------- |
| `-c, --config` | Path to aurora.yaml                          |
| `--bc`         | Bounded context name                         |
| `--all`        | Push all bounded contexts                    |
| `--dry-run`    | Preview without making changes               |
| `-v, --verbose`| Show detailed output                         |

```bash
aurora sheets push --bc iam
aurora sheets push --all
aurora sheets push --bc iam --dry-run
```

### `aurora sheets pull` — Pull Sheets to YAML

```bash
aurora sheets pull [FLAGS]
```

| Flag           | Description                                  |
| -------------- | -------------------------------------------- |
| `-c, --config` | Path to aurora.yaml                          |
| `--bc`         | Bounded context name                         |
| `--all`        | Pull all bounded contexts                    |
| `--dry-run`    | Preview without making changes               |
| `--no-backup`  | Skip backup before writing                   |
| `-v, --verbose`| Show detailed output                         |

```bash
aurora sheets pull --bc iam
aurora sheets pull --all --no-backup
```

**Backup:** Creates backup in `./backups/aurora-schemas/` before writing (unless
`--no-backup`).

### `aurora sheets diff` — Compare YAML vs Sheets

```bash
aurora sheets diff [FLAGS]
```

| Flag           | Description                                  |
| -------------- | -------------------------------------------- |
| `-c, --config` | Path to aurora.yaml                          |
| `--bc`         | Bounded context name                         |
| `--all`        | Diff all bounded contexts                    |
| `--summary`    | Show only summary                            |

```bash
aurora sheets diff --bc iam
aurora sheets diff --all --summary
```

### `aurora sheets validate` — Validate connection

Tests API authentication, sheet access, and lists modules found.

```bash
aurora sheets validate --bc iam
```

### `aurora sheets list` — List bounded contexts

Shows all configured bounded contexts with spreadsheet IDs.

```bash
aurora sheets list
```

### Spreadsheet Structure

| Sheet            | Purpose                                    |
| ---------------- | ------------------------------------------ |
| `DATA`           | Dropdown values, validations (don't modify)|
| `TEMPLATE`       | Template duplicated for new modules        |
| `MODULES`        | Index with hyperlinks to module sheets     |
| `{module-name}`  | One sheet per module                       |

### Key Sync Details

- **Booleans:** `✓` (CHAR 9989) = true, empty = false
- **Pull is idempotent:** If no content changes, YAML files are NOT modified
- **Preserved fields** (not in spreadsheet, kept on pull):
  `relationship.singularName`, `relationship.aggregateName`,
  `relationship.modulePath`, `relationship.key`, `relationship.field`,
  `relationship.avoidConstraint`, `webComponent`
- **Interactive:** Without `--bc` or `--all`, commands prompt via `@inquirer/select`

---

## Execution Flow (Code Generation)

### 1. Identify Action

Ask the user what they want to do:

1. **Generate/Regenerate module** — Regenerate code from existing YAML
2. **Add package** — Install preconfigured package (auditing, oauth, etc.)
3. **Create project** — Create new Aurora project (rare)

### 2. Gather Information

**For Generate/Regenerate Module:**

1. Ask which bounded context and module to regenerate
2. ONLY if you can't identify them, list available YAMLs in `cliter/` using Glob
3. **Always use `-ft` flags** (force + tests) — do NOT ask, this is mandatory

**For Add Package:**

1. Run `aurora add back` to show available packages
2. Ask which package to install
3. Ask if `--force` is needed

### 3. Execute and Report

```
Command executed successfully
aurora load back module -n=tesla/model -ft

Regenerated Files:
  - src/@api/tesla/model/controllers/...
  - src/@app/tesla/model/domain/...

Preserved Files (modified hash):
  - src/@app/tesla/model/application/create/create-model.command-handler.ts

Summary:
  - X files regenerated
  - Y files preserved
```

---

## Error Handling

| Error                    | Solution                                          |
| ------------------------ | ------------------------------------------------- |
| CLI not found            | Report that Aurora CLI is not installed            |
| YAML not found           | Report expected path and suggest creating it       |
| Permission error         | Report and suggest solutions                       |
| `GOOGLE_SERVICE_ACCOUNT` | Set env var with base64-encoded service account    |
| Sheets API not enabled   | Enable Google Sheets API in Google Cloud Console   |
| Sheets permission denied | Share spreadsheet with service account email       |
| SOPS key not found       | Check `--key-file` path or `SOPS_AGE_KEY_FILE`    |
| Provision credentials    | Set required env vars (IONOS/PLESK API keys)       |

---

## Related Skills

| Skill                      | When to Use Together                              |
| -------------------------- | ------------------------------------------------- |
| `aurora-project-structure` | Locate generated files and YAML schemas           |
| `aurora-schema`            | Edit YAML schemas before regeneration             |
| `aurora-cqrs`              | Understand CQRS components that get regenerated   |
| `aurora-origin-merge`      | Merge `.origin` files after regeneration          |
| `conventional-commits`     | Create commits after CLI operations               |

---

## Resources

- **YAML Definitions**: `cliter/[bc]/[module].aurora.yaml`
- **Lock Files**: `cliter/[bc]/[module]-lock.json`
- **Generated Code**: `src/@api/` and `src/@app/`
- **Config File**: `aurora.yaml` (provision, deploy, env, sheets)
