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

## Documentation conventions

Project documentation is partitioned by concern. Putting prose in the wrong place creates noise:

- **`CLAUDE.md` (this file)** — present-state invariants, conventions, commands, architecture. Reads as a snapshot of *what is*, not *what changed*. No SPEC-N tags, no "Migration note" subsections, no time-bound prose tied to a specific change.
- **`openspec/specs/<capability>/spec.md`** — formal capability requirements (SHALL / MUST / MAY), authored via OpenSpec deltas.
- **`openspec/changes/<change>/design.md`** — decision rationale at the time the change was proposed (frozen historical record once archived).
- **`openspec/changes/archive/<date>-<change>/archive-memo.md`** — transient migration notes, regen warnings, rollout hints, follow-up pointers. This is the canonical home for "modules regenerated after this SPEC will see X" prose.

Active deferrals (a widget temporarily disabled at codegen pending a future change) are documented in `CLAUDE.md` as **present-state invariants** ("widget X is currently disabled at codegen") with a tracking pointer to the future change — NOT as past-tense migrations ("X was deferred in SPEC-N").

Migration notes from past changes do NOT live in `CLAUDE.md` — look in the relevant archive memo under `openspec/changes/archive/`.

## Common Commands

Package manager: **pnpm** (pinned via `packageManager` in `package.json`). Enable once with `corepack enable`.

| Task              | Command                                                             |
| ----------------- | ------------------------------------------------------------------- |
| Install deps      | `pnpm install` (use `--frozen-lockfile` in CI)                      |
| Build             | `pnpm build` (cleans `dist/` then compiles with `tsc`)              |
| Test              | `pnpm test` (Mocha + Chai, also runs lint via `posttest`)           |
| Run single test   | `pnpm exec mocha --forbid-only "test/commands/hello/index.test.ts"` |
| Lint              | `pnpm lint` (ESLint with oclif + prettier configs)                  |
| Run CLI (dev)     | `./bin/dev.js <command>` (rebuild required after editing `src/templates/**` or `src/generator/**`)¹ |
| Run CLI (prod)    | `./bin/run.js <command>` (requires build first)                     |
| Generate manifest | `pnpm prepack` (creates oclif.manifest.json + updates README)       |

¹ The dev runner's entry is `bin/dev.js`, which loads via `ts-node`, but oclif resolves commands from `./dist/commands` (per `package.json::oclif.commands`). From there every internal import (`generator/engine/template-engine.js`, `generator/domain/*.js`, etc.) is read from `dist/`, NOT from `src/`. Static template files (`.eta`) are also loaded relative to `dist/templates/codegen/`. After editing anything under `src/templates/` or `src/generator/`, run `pnpm build` so `dist/` reflects your changes (`pnpm build` does `tsc -b && shx cp -r src/templates dist/`). Edits to `src/commands/` follow the same rule. Test files in `test/**` and pure CLI smoke (`bin/dev.js --help` for top-level flags) work without rebuilding.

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

## Origin file management

`catalyst generate` is non-interactive: it writes files, logs `[ORIGIN FILE CREATED] <path>` for each `.origin` produced, and ends with a single closing line `N origin file(s) pending review. Run "catalyst origin list" to inspect or "catalyst origin review" for an interactive walk-through.` It does NOT prompt at the end of the run. There is no `--no-review` flag.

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

src/commands/origin/  ← thin oclif command shells
  list.ts diff.ts accept.ts reject.ts ignore.ts review.ts
```

`origin review` imports the SAME domain functions as the five scriptable verbs. A behaviour change in `acceptOrigin` propagates identically to both the AI-facing verb and the interactive flow — single source of truth.

## Frontend module emission matrix

Each aggregate module emits three feature files under `src/templates/codegen/frontend/module/__module_name__/features/`. Which files are emitted and what they contain depends on the schema's `front.detailMode`:

| `detailMode`      | `<mod>-form.component.ts` | `<mod>-detail.component.ts` | `<mod>-list.component.ts` |
|-------------------|----------------------------|------------------------------|-----------------------------|
| `view` (default)  | emitted (fields populated) | emitted (thin shell + `<au-<mod>-form/>`) | standalone list |
| `dialog`          | emitted (fields populated) | **NOT emitted** (skipped by `front.handler.ts::generateModuleFiles` via `excludedFiles`) | list + `<hlm-dialog>` + `<au-<mod>-form/>` via `dialog-frame.eta` |

`<mod>-form.component.ts` is emitted in every cell. Custom form bodies are supported via the `AURORA:FORM-FIELDS-START/END` preservation region inside the form file — any developer edit is preserved byte-for-byte across regens (no separate `formMode` schema flag; the region alone provides the customization seam).

**Form component contract** (signal-based API):

```typescript
readonly initial = input<T | null>(null);             // null = new, object = edit
readonly mode = input.required<'new' | 'edit'>();     // required — compile error if shell omits it (prevents clone-from-existing footgun)
readonly save = output<T>();                          // emitted on valid submit
readonly cancel = output<void>();                     // shell decides side-effect (router.back vs ctx.close)
submit(): void;                                       // public — shells call from their Save button (uses template-ref `#form`)
```

The form is a **dumb leaf**: owns `FormGroup` + validators + field layout, does NOT own mutations, frame, or action buttons. Frame + buttons live in the shell's partial (`view-frame.eta` for view mode, `dialog-frame.eta` for dialog mode). Both partials use `<au-<mod>-form #form />` + `f.submit()` / `ctx.close()` bindings.

**Required indicator** — Every form widget (except `boolean-field` and the disabled `grid-select-multiple-elements` stub) emits its `<label>` through the centralized partial `partials/form/field-label.eta`. When the property satisfies `property.nullable === false && property.type !== 'boolean'` (same predicate as `Validators.required` in `property-validators.ts::getValidators`), the partial appends `<span aria-hidden="true" class="text-muted-foreground/70 text-xs align-top ml-0.5">*</span>` after the label text. The host partial additionally emits `aria-required="true"` on the underlying control:

- native `<input>` / `<textarea>` for the simple field partials
- `<hlm-date-picker>` for `date-field`
- `<hlm-select-trigger>` for `enum-field` (single + multi) and the `select` / `multiple-select` relationship partials
- the Aurora wrapper host (`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, `<aurora-grid-select-element>`) for the searchable / grid relationship partials

The Aurora wrapper relationship partials are wrapped inside `<hlm-field>` so the centralized label partial emits `<label for="<propCamel>">` ABOVE the wrapper. The wrappers expose an `[inputId]` input (Aurora-side, separate change) that forwards to the internal Spartan `<hlm-combobox-input id=...>`, so `<label for=>` and `<input id=>` match and click-on-label focuses the combobox input. The `[placeholder]` of these wrappers is now a generic localized hint (`t('Select')`); the field identity lives in the `<label>` above. Boolean fields (`<hlm-switch>`) are exempt — consistent with the validator-emission rule that skips `Validators.required` for booleans.

**Data access** — generated shells (both view and dialog) consume the `useAggregateShell<T>({ listConfig, detailConfig })` composable from `@aurora/lib/` (hand-authored in `aurora-catalyst/frontend/src/@aurora/lib/use-aggregate-shell.ts`, NOT emitted by the CLI). Its surface: `fetchForEdit(id)`, `save(value, mode)`, `setInitial(v)`, `initial: Signal<T|null>`, `loading: Signal<boolean>`, `error: Signal<Error|null>`. The composable wraps `useGraphqlDetail` + `useGraphqlList`.

**Spartan dialog convention** (confirmed from `aurora-catalyst-prototype/src/.../customers-list.ts` + `customer-dialog.ts`):

- Import `HlmDialogImports` from `@spartan-ng/helm/dialog` (covers `<hlm-dialog>`, `<hlm-dialog-content>`, `<hlm-dialog-header>`, `<hlm-dialog-footer>`, `*hlmDialogPortal`, etc.).
- Bind state as `[state]="open() ? 'open' : 'closed'"` (string, NOT boolean `[open]`) and listen to `(closed)` (NOT `(close)`).
- Content uses `<hlm-dialog-content *hlmDialogPortal="let ctx">`; `ctx.close()` dismisses from inside.

**Routes** — Routes are generated by a `ts-morph` codewriter, not by `.eta` templates. The target shape (view → `/` + `/new` + `/edit/:id`; dialog → only `/`) is documented in `openspec/specs/frontend-module-generator/` as a contract for a follow-up codewriter change.

**Relational dispatch.** The form-body partial dispatches 8 `widget.type` values to relationship partials in `src/templates/codegen/partials/relationships/`:

| `widget.type`                    | List size      | Partial                                | Component / primitive                                                |
|----------------------------------|----------------|----------------------------------------|----------------------------------------------------------------------|
| `select`                         | <20            | `select.eta`                           | Spartan `<hlm-select>`, `formControlName` binding                    |
| `multiple-select`                | <20            | `multiple-select.eta`                  | Spartan `<hlm-select-multiple>`, FormControl is `string[]`           |
| `search-select`                  | 20–500         | `search-select.eta`                    | `<au-search-select>` (Spartan combobox sync), `[value]/(valueChange)` |
| `multiple-search-select`         | 20–500         | `multiple-search-select.eta`           | `<au-multiple-search-select>` (combobox-multiple sync), `string[]`   |
| `async-search-select`            | 500+           | `async-search-select.eta`              | `<au-async-search-select>` (combobox + debounced searchChange)       |
| `async-multiple-search-select`   | 500+           | `async-multiple-search-select.eta`     | `<au-async-multiple-search-select>` (combobox-multiple + searchChange) |
| `grid-select-element`            | dialog table   | `grid-select-element.eta`              | `<aurora-grid-select-element>`, `[value]/(valueChange)`              |
| `grid-select-multiple-elements`  | (disabled)     | `grid-select-multiple-elements.eta` (stub — see deferral note below) | runtime `<au-grid-select-multiple-elements>` (manager pattern, requires `useRelationshipPivot` orchestrator) |

For each relational property the **form component** gains an input signal `<relSingularName>Options: input<TargetAggregate[]>([])`; for grid types it ALSO gains `<relSingularName>Columns: input<DataTableColumnDef<T>[]>([])`. For the four search-select variants the relationship partial pipes `<relSingularName>Options()` through `ToOptionsPipe` at the binding site — `[options]="<rel>Options() | toOptions:'<displayFieldExpr>'"` — where `<displayFieldExpr>` is the target aggregate's `front.displayField` (identifier wrapped as `{id}` or template `{code} - {name}`), resolved via `it.crossSchema.getTargetDisplayFieldTemplate(modulePath)`. No `<rel>AsOptions` computed is emitted; the `Option[]` adaptation is centralized in `@aurora/pipes/to-options.pipe.ts`. For the two async variants the form template ALSO emits a default `onSearch<RelPascal>(query)` stub for in-memory filtering.

**Many-to-many form widgets.** The three m2m widget variants (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`) are wired end-to-end: each emits a FormControl named via `getPropertyName(property)` — i.e. `<relationship.singularName>Ids` in camelCase (e.g. `applicationIds`) — initialized with `[]` and holding `string[]` of FK ids. An m2m property WITHOUT a `widget.type` does NOT render and does NOT receive a FormControl (opt-in per side of the relationship).

The form component's `effect` projects the denormalized read shape into the normalized control shape before reset. The projection is null-safe at both the array level and the element level because `aurora.types.ts` types the relation as `Maybe<Array<Maybe<TargetAggregate>>>` (graphql-codegen's default for an optional list of optional refs), so the codegen MUST defend against both nulls:

```ts
effect(() => {
  const init = this.initial();
  if (!init) return;
  this.signalForm.reset({
    ...init,
    applicationIds: (init.applications ?? []).flatMap((application) => (application?.id ? [application.id] : [])),
    // ... one line per m2m property with a widget
  });
});
```

A naive `init.applications?.map((application) => application.id) ?? []` fails Angular strict compilation with TS18047 (`'application' is possibly 'null'`). The `flatMap` form is honest about the doubly-optional shape AND emits an empty array when an element is null/missing `id`. The lambda parameter is named after the relation's `singularName` for readability (NOT a generic `x`).

Aggregates with NO m2m widget emit the legacy `this.signalForm.reset(init)` without the spread/projection wrapper — zero diff on regen.

**M2M validators.** `getValidators(property)` in `src/generator/domain/property-validators.ts` emits `[Validators.required, arrayMinLengthValidator(1)]` when the m2m property is `nullable: false`, and `[]` when `nullable: true`. The form template adds `arrayMinLengthValidator` to its `@aurora` import only when at least one m2m property in the aggregate is non-nullable. `arrayMinLengthValidator` is hand-authored at `aurora-catalyst/frontend/src/@aurora/validators/array-min-length.validator.ts` (NOT codegen — same convention as `useAggregateShell`).

**M2M write contract.** The mutation payload over the GraphQL boundary continues to carry `applicationIds: [ID]` (string array of FK ids). The shape translation between denormalized read (`applications: OAuthApplication[]`) and normalized write (`applicationIds: string[]`) lives in the form component, NOT in the aggregate or in the repository. The backend `OAuthCreateClientInput` / `OAuthUpdateClientInput` DTOs and the Sequelize repository hook (`createdAggregateHook` / `updatedByIdAggregateHook` calling `model.$add('applications', aggregate.applicationIds)`) remain unchanged.

The four search-select Aurora wrappers also expose `(touched)` output wired to the popover `(closed)` event — the partial connects it to `signalForm.controls.<prop>.markAsTouched()` so validators fire when the user opens and closes the combobox without selecting.

The **resolver template** pre-loads options for every relational property in parallel via `forkJoin({ ... })`. Resolver shape with relations: `{ item, <rel>Options }` (detail), `{ pagination, <rel>Options }` (list), `{ <rel>Options }` (new). Aggregates without relational properties get a simpler resolver returning `item` (detail) or `pagination` (list) directly.

The **shell templates** (detail/list) detect relational fields and forward `<rel>Options` + `<rel>Columns` to `<au-<mod>-form>` via `view-frame.eta` / `dialog-frame.eta` partials. The shell sources columns from the target aggregate's `get<TargetPascal>StandaloneColumns({ translator })` factory.

**FK column auto-include.** For each many-to-one FK property, the list `<mod>.columns.ts` emits an additional column with dot-path id `<rel>.<targetDisplayField>` and `relation: { association: '<rel>' }`. The target's `<targetDisplayField>` is resolved from the target aggregate's `front.displayField` schema attribute (default `'name'`); see "displayField semantics" below for both shapes. The list-component derives `getRelationIncludes(this.baseColumns)` and passes the resulting tree as `include` to every `paginate()` call. Search/sort/filter on FK columns work automatically via `toSequelizeWhereKey` (translates `'a.b'` to `'$a.b$'` for Sequelize) and `toSequelizeOrderEntry`. Header i18n key: `<bcKebab>.<modKebab>.<TargetPascal>` (e.g. `iam.permission.BoundedContext`).

**`front.displayField` semantics.** A single attribute carries the aggregate's human-readable display label. The codegen auto-detects the value's shape:

- **Identifier shape** — a bare JS identifier (e.g. `'email'`). Used directly as a property reference for FK accessor-key emission, list-component delete-toast property access, and any consumer that needs a single field. Default (when unset) is `'name'`.
- **Template shape** — an interpolation template containing one or more `{<identifier>}` placeholders (e.g. `'{code} - {name}'`). The codegen substitutes each placeholder with `<row>.<identifier>` at emit time. Anything that does not match `{<JS-identifier>}` (e.g. `{}`, `{not.a.field}`, `{123invalid}`) is emitted verbatim. For consumers that can only handle a single property (FK accessor-key, delete-toast), the codegen falls back to the **first identifier** in the template; if no valid placeholder exists, falls back to `'name'`.

Helpers live in `src/generator/domain/display-field.ts` (`getDisplayField`, `getDisplayFieldExpr`, `getDisplayFieldFirstIdentifier`) and are reachable from templates via `it.filters.<name>`. Cross-schema FK resolution uses `it.crossSchema.getTargetDisplayField(modulePath)`, which returns the first identifier (suitable for accessor-key emission).

**Cells folder convention.** The frontend lib at `aurora-catalyst/frontend/src/@aurora/components/data-table/` distinguishes two component groups:

| Folder | Role | Examples |
|--------|------|----------|
| `cells/` | Read-only data formatting/visualization. Inyected via `flexRenderComponent`, derive render from `CellContext`/`HeaderContext`, no side effects on table state. | `BooleanCell`, future `DateCell`, `BadgeCell`, `CurrencyCell`, `EnumCell` |
| `components/` | Table chrome and state-mutating interactions. Toolbar pieces and selection that depend on the tanstack mutation API (`Table<T>`, `setColumnVisibility`, `toggleAllRowsSelected`, etc.) | `column-toggle`, `sort-button`, `table-pagination`, `table-search`, `table-export`, `table-filters`, `row-selection`, `head-selection` |

`row-selection` and `head-selection` stay under `components/` despite being inyected via `flexRenderComponent` because they mutate selection state, not because they format. New cell renderers MUST land under `cells/`.

**Boolean cell dispatch.** For each property with `type: boolean` (excluding ID and many-to-one), the `<mod>.columns.ts` template emits a column with `cell: () => flexRenderComponent(BooleanCell, { inputs: {} })` (instead of the default string-coercion cell). The empty `inputs: {}` is mandatory: under `strict: true`, tanstack's `OptionalKeys` helper treats `input<T>(default)` declarations as still requiring an explicit options arg — the runtime applies the defaults declared at the component level.

**Cell renderer reactivity rule.** Cell components in `cells/` MUST expose values from the `CellContext` via a getter (`get value()`), NOT via `computed(() => context.getValue())`. `injectFlexRenderContext()` returns a Proxy that delegates `.getValue()` to the directive's current `props` — but `getValue()` is a method, not a signal. `computed()` tracks no dependencies and caches forever, so the cell never re-renders when the row data changes (visible bug: edit `isActive`, icon stays stale until F5). The getter is re-evaluated on every change detection cycle, and `FlexRenderDirective.dirtyCheck()` calls `markForCheck()` on the cell when props change — getter + OnPush + markForCheck keeps the render reactive. Same rule applies to all future cells: `DateCell`, `BadgeCell`, `EnumCell`, etc. Imports of `flexRenderComponent` and `BooleanCell` are added via `it.gen.importManager()` only when the aggregate has at least one boolean property. The column emits `sortable: true`, `filterable: true`, `exportable: true`, NO `searchable` (text search over `"true"/"false"` is not useful). `BooleanCell` defaults: `lucideCheck` + `text-emerald-600` for true, `lucideMinus` + `text-muted-foreground/60` for false. Defaults assume "true = positive" semantics (works for `isActive`, `isPublished`); for inverted semantics (`isDeleted`, `isLocked`) the developer overrides via `inputs: { trueIcon, falseIcon, trueClass, falseClass }` directly in the generated `<mod>.columns.ts` and accepts `.origin` review on next regen.

**Column width emission (`<mod>.columns.ts`).** Every emitted column carries an explicit `size` (rigid columns) or `size + minSize` (elastic columns) pair so the `<au-data-table>` triple-lock layout has stable widths and `isRigidColumn` / `isElasticColumn` classify each column correctly (without explicit values, TanStack injects `size: 150, minSize: 20`, collapsing every column to elastic-no-minimum and causing width jitter between pages).

The heuristic table lives in `src/generator/domain/column-width.ts` and is reachable from templates via `it.filters.getColumnSizingForProperty(property, options?)`:

| Aurora `property.type` | Classification | `size` | `minSize` |
|---|---|---|---|
| `boolean` | rigid | 100 | — |
| `date`, `timestamp` | rigid | 140 | — |
| `enum` | rigid | 120 | — |
| `int`, `bigint`, `smallint`, `decimal`, `float` | rigid | 100 | — |
| `id` | rigid | 280 | — |
| `varchar`, `char` with `(maxLength ?? length) > 100` | elastic | 300 | 160 |
| `varchar`, `char` with `(maxLength ?? length) ≤ 100` or absent | elastic | 200 | 120 |
| `text` | elastic | 300 | 160 |
| `password` | elastic | 200 | 120 |
| FK relation label (`{ isFkLabel: true }`) | elastic | 220 | 140 |
| Any other / unmatched | elastic | 200 | 120 |

The string-length precedence is `property.maxLength ?? property.length` (same as `getDefaultSpan` in `property-width.ts`). Email/URI specialization is intentionally not implemented at this iteration — Aurora's YAML has no `format` discriminator and name-based heuristics are fragile; generic varchar sizing covers the common cases. Email columns get 200/120 (or 300/160 if `maxLength > 100`); URL columns the same. The trade-off is documented in `openspec/changes/archive/<date>-emit-responsive-data-table-columns/design.md`.

**Sticky pinning (`<mod>-list.component.ts`).** The runtime-composed `actions` and `select` columns are emitted unconditionally with `sticky: 'left'`. The flag is a top-level property on `DataTableColumnDef<T>` (not `meta.sticky`) consumed by `<au-data-table>` to anchor those columns to the left edge under horizontal scroll. There is no schema flag to disable it — consumers who want non-sticky `actions` edit the generated list-component by hand and accept `.origin` review on next regen.

**Sidebar icon registration (`<bc>-icons.providers.ts`).** The codegen owns a per-bounded-context aggregator file emitted next to `<bc>.navigation.ts` (`frontend/src/app/domains/admin/bounded-contexts/<bc>/<bc>-icons.providers.ts`). It exports `<bcCamel>Icons`, an object literal whose keys are every `lucide*` icon referenced by NavItem/NavSubItem in the navigation file (root + nested `items[]`), deduplicated and sorted alphabetically. The file is `@aurora-catalyst-generated` and fully overwritten per regen — hand edits are not preserved.

The sidebar shell `frontend/src/app/domains/admin/layout/sidebar/nav-main.ts` consumes those aggregators with a spread inside `provideIcons({...})`. Framework icons (sidebar chrome — `lucideSquareTerminal`, `lucideBot`, `lucideBookOpen`, `lucideSettings2`, `lucideLayoutDashboard`, `lucideChevronRight`) stay inline in `nav-main.ts`; BC-specific icons MUST live in the aggregator. The codegen's `registerBcAggregatorInNavMain` helper is idempotent: on every front-module regen it ensures `nav-main.ts` has the `import { <bcCamel>Icons } from '../../bounded-contexts/<bc>/<bc>-icons.providers'` line and a `...<bcCamel>Icons` spread inside the `provideIcons` argument; second invocations are no-ops. When `provideIcons` is invoked with anything other than an inline object literal (e.g., `provideIcons(allIcons)`), the bootstrap logs `[NAV-MAIN BOOTSTRAP SKIPPED]` and leaves `nav-main.ts` untouched — the aggregator file is still emitted and the developer wires it manually.

**Key code-writer methods**: `generateFrontIconsProviders(srcDir, bcName)` and `registerBcAggregatorInNavMain(srcDir, bcName)` in `src/generator/engine/code-writer/code-writer.ts`. Both are invoked from `front.handler.ts::generateFrontModule` after `generateFrontNavigation`, so the aggregator always reflects the latest navigation state.

**Empty-list translation seeding (`No<PluralPascal>Found`).** Every generated `<mod>-list.component.ts` binds `[emptyMessage]="t('<bc>.<mod>.No<Plural>Found')"`. The `generateFrontTranslations` handler seeds that key in `frontend/public/i18n/<bc>/<lang>.json` with a language-aware default: `'No <pluralLower> found.'` for `en`, `'No se encontraron <pluralLower>.'` for `es`, fall-through English form for any other langCode. The seeding is idempotent default-only — manually edited values are NOT overwritten on regen. The `pluralLower` is derived from `this.moduleNames` by replacing `-` with space (same precedent as `singularLower` for the form's helper text). The dispatch map `NO_RESULTS_FOUND_DEFAULTS` lives at the bottom of `code-writer.ts`; adding a new language is one entry.

**`grid-elements-manager` widget is currently disabled at codegen.** When a YAML declares `widget.type: 'grid-elements-manager'`, the dispatch emits a `console.warn` and skips the field (silent fall-through avoided). The full Spartan + nested-writes implementation is pending `aurora-core-back` support for nested writes; until then a legacy Material partial `grid-elements-manager-web-component.eta` is kept as historical reference.

**`grid-select-multiple-elements` widget is currently disabled at codegen.** The runtime component `<au-grid-select-multiple-elements>` implements a manager pattern (`linkedData` / `candidatesData` / `linkRequested` / `unlinkRequested`, orchestrated by `useRelationshipPivot<TLinked, TCandidate, TPivot>` in a shell — detail or list-with-dialog), and m2m membership is treated as derived state on a pivot table rather than as a `string[]` field on the parent aggregate. The codegen does not yet emit that orchestration. The widget is filtered out of `form-body.eta::isRenderableField`; the partial `grid-select-multiple-elements.eta` is a stub HTML comment; and the form templates hard-code `hasGridSelectMultipleField = false` so the orphan `GridSelectMultipleElementsComponent` import is not emitted. Schemas may still declare the widget — the field will simply have no UI in the generated form. Tracking: pending `pivot-and-displayfield-emission-strategy` proposal.

**Key templates:**

- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` — dumb form component
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta` — view-mode thin shell
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` — list + `isDialog` branch
- `src/templates/codegen/partials/form/view-frame.eta` — view-mode frame partial (toolbar + card)
- `src/templates/codegen/partials/form/dialog-frame.eta` — dialog-mode frame partial (hlm-dialog-content + footer)
- `src/templates/codegen/partials/form/form-body.eta` — shared fields body (emits `<form [formGroup] (ngSubmit)="submit()">`)
- `src/templates/codegen/partials/form/field-label.eta` — centralized `<label>` emission for Family A partials with the required-marker rule (asterisk span + `aria-hidden`)
- `src/generator/handlers/front.handler.ts::generateModuleFiles` — emission planner, skips detail template when `detailMode === 'dialog'` via `excludedFiles` injection

## CI/CD

GitHub Actions workflows handle testing (matrix: Ubuntu/Windows, multiple Node versions), automatic release creation on push to main (with version checking), and npm publishing on GitHub release.

<!-- SKILLS-INDEX-START -->
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/commit:{SKILL.md}|skills/commit-pr:{SKILL.md}|skills/conventional-commits:{SKILL.md}|skills/eta-templating:{SKILL.md}|skills/hbs-to-eta:{SKILL.md}|skills/openspec-apply-change:{SKILL.md}|skills/openspec-archive-change:{SKILL.md}|skills/openspec-explore:{SKILL.md}|skills/openspec-propose:{SKILL.md}|skills/prettier:{SKILL.md}|skills/skill-creator:{SKILL.md,SKILL-TEMPLATE.md}|commands:{apply.md,archive.md,explore.md,propose.md}
<!-- SKILLS-INDEX-END -->
