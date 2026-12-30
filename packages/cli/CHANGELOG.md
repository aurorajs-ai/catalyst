# Changelog

All notable changes to `@aurorajs.dev/catalyst-cli` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- **`catalyst provision` no longer needs Ansible Galaxy.** The server takes the `community.general`
  collection from its GitHub repository, pinned by commit, at the same version (12.6.6). An outage of
  `galaxy.ansible.com` stopped every `provision` that had to build the Ansible environment of a server.
  The next `provision` builds that environment again and installs `git` if the server does not have it.

### Changed

- **BREAKING: the generator no longer knows two old YAML keys.** A property that declares `readonly`
  gets no warning and stays writable: declare `readOnly`. A module that declares `hasAuditing` loads with
  no error and is not audited: declare `auditing: { isActive: true }`. The published grammar
  rejects both keys, so only the editor reports them. `catalyst generate` also stops the rewrite of a
  resolver import that points at `data-access/<module>.resolvers` in a `*.routes.ts` file. The README
  drops the guides that only served projects older than 10.0.0. A major version bump is required.

- **BREAKING: the two auditing switches carry the name of their module.** In the `tools` package,
  `AUDITING_ENABLED` becomes `AUDITING_DATA_CHANGE_ENABLED` and `HTTP_MONITORING_ENABLED` becomes
  `AUDITING_HTTP_COMMUNICATION_ENABLED`. Their behavior does not change, and the backend does not read
  the old names. **An old key with `false` has no effect any more: its log starts to record again, with
  no error and no warning.** To migrate, rename both keys in the `.env` of every environment
  (`.env.<env>.enc` included), keep their value, and ship the rename in the same deployment as the new
  code. In the local `.env`, rename them before `catalyst upgrade`: the command writes a missing key
  with `true` and leaves the old one in place. A major version bump is required.

- **BREAKING: the web application holds no token.** With `identity`, the backend keeps the tokens in a
  server-side session and the browser holds one `HttpOnly` cookie. `OAUTH_APPLICATION_CODE`,
  `OAUTH_APPLICATION_SECRET` and `APP_CORS_ORIGIN` are required, the frontend and its backend must be same-site, `aurora` is a
  confidential client, `POST /auth/refresh` is removed and every user signs in again. An installed
  project follows "Upgrade to the browser session" in the README.

- **BREAKING — the CLI requires Node.js 24.** `engines.node` moves from
  `^22.22.2 || ^24.15.0 || >=26.0.0` to `^24.15.0 || >=26.0.0`, the minimum the
  rest of the toolchain already assumes (native TypeScript type stripping,
  Capacitor 9). `@types/node` follows the minimum (`^24`), so the compiler
  rejects APIs that Node 24 does not have. Upgrade Node before you upgrade the CLI.

- **BREAKING: the folder that holds everything a project declares is now `blueprint/`.**
  The CLI reads and writes module definitions, locks, package manifests and sidecars only under
  `blueprint/`, resolved from the single constant `BLUEPRINT_FOLDER`. There is no fallback and no
  detection of the previous folder name: `catalyst generate` fails with "blueprint/ folder not
  found" when it is missing. Generated files carry `@source blueprint/...`. A project migrates once
  with a `git mv` of the folder and a rewrite of its paths and headers; a lock integrity is carried
  only when it matched the file before the rewrite. A major version bump is required.
- **BREAKING: `catalyst upgrade` no longer migrates module definition files.** The
  `<module>.aurora.yaml` to `<module>.module.yaml` rename (step 2 of the command, with its
  migration commit) is removed: no known project holds a `*.aurora.yaml` module file. A project
  that still has one renames it by hand; `catalyst generate` names the missing `.module.yaml` path.
- **BREAKING: a process step declares `action: <id>` instead of `screen: <bc>.<module>`.** In
  `blueprint/<bc>/processes.yaml` a step is `{ action, optional? }`, where `action` is the id of a
  guided action of `blueprint/<bc>/actions.yaml` of the same bounded context. `pnpm processes:validate`
  rejects `screen` with an error that names the replacement, and checks the action of every `active`
  process against that file (a `planned` or `retired` process only needs a kebab-case id). To migrate,
  for each step take the action of `blueprint/<bc>/actions.yaml` whose route is `/<bc>/<module>`,
  declare an `open` action (with a label for every manual language) when none exists, then run
  `pnpm processes:validate`.

### Added

- **`relationship.traversableInTenantScope` — declare which relations a
  tenant-scoped read may cross.** An optional boolean inside a property's
  `relationship` block (FK side or `type: relationship` navigation side). `true`
  lets a `hasTenant: true` aggregate's reads cross that relation ONE hop; absent
  or `false` declares nothing, and the generator never infers it. It does not
  tenant-scope the target of the relation. The generator turns the declared
  relations into the `allowedRelations` option of every emitted
  `@TenantConstraint`, named as the field schema names them.
- **`hasCustomFields` opt-in — custom-field-value satellite table (backend
  codegen, group 1).** A new top-level, optional boolean on a module's
  `*.aurora.yaml` (mirrors `hasOAuth`/`hasTenant`/`hasAuditing` in placement,
  NOT in required-ness — absent or `false` is a strict no-op, non-breaking
  for every existing schema). When `true`, the generator emits, sibling to
  the parent module's own Drizzle schema:
  - a dedicated `<bc>-drizzle-<module>-custom-field-value.schema.ts` value
    table (`<bc>_<module>_custom_field_value`) with `id`, `rowId`, a hard FK
    to the parent (`<module>Id`), a soft-referenced `definitionId` (no FK —
    the target is a dynamic, tenant-authored definition row), the typed
    value columns (`valueText`, `valueNumber`, `valueDate`, `valueBoolean`,
    `valueOptionId`, `valueOptionIds` uuid array), timestamps, a UNIQUE
    composite index on (`<module>Id`, `definitionId`), and plain indexes on
    the FK/`definitionId`/option columns;
  - the `customFieldValues` one-to-many Drizzle relation (RQB v2) on the
    parent, plus the value table's own inverse `r.one` entry, upserted into
    the per-BC `<bc>.relations.ts` relation whitelist so
    `where: { customFieldValues: {...} }` passes the DSL's default-deny
    validator;
  - the `customFieldValues` GraphQL field + a dedicated
    `<AggregateName>CustomFieldValue` type, and a `@ResolveField` resolver
    stub (query wiring intentionally deferred — no read-side handler exists
    yet for the satellite table);
  - a `customFieldValues` `relation` entry (plus its own target FieldSchema
    array) in the module's `*.field-schema.ts`, so `@Format`/`@ApplySchema`
    recurse into value rows.

  Pivot (many-to-many join) tables are explicitly excluded — custom fields
  attach to first-class aggregates only.
- **`catalyst add frontend` — Identity (IAM + OAuth) frontend package.** A
  single combined frontend installer that copies the `iam` and `o-auth` BC
  template trees and wires the four shared composition-root files:
  `routes.ts` (lazy routes), `navigation-data.ts` (nav import+spread),
  `nav-main.ts` (icons spread in `provideIcons`), and `aurora.provider.ts`
  (swaps `AnonymousCurrentAccountAdapter` → `CurrentAccountIamAdapter` and
  removes the old anonymous import). All four ops are idempotent (skip-if-
  present). Does NOT add npm deps, touch `domains/auth/`, or touch navigation
  i18n keys (all present in the scaffold). Run from the monorepo root after
  installing the backend Identity package.
- **`catalyst add frontend` — cwd alignment.** `addFrontPackage` now resolves
  a single `<root>/frontend` directory used for BOTH the copy destination AND
  the installer's CodeWriter base, matching the backend behavior. A clear error
  is thrown when `frontend/src` does not exist under cwd. The frontend post-
  install message is now surfaced after `spinner.succeed()` (previously
  discarded).
- **`catalyst add backend` — Identity (IAM + OAuth) package.** A single
  combined installer that drops `iam` + `o-auth` into a clean Aurora install
  and wires the `@bridges` composition root to local-provider mode. The two
  bounded contexts are indivisible (the `iam-client-reader` cross-BC bridge
  requires both). Installs runtime deps (`nestjs-i18n`, `@nestjs/jwt`,
  `@nestjs/passport`, `passport`, `passport-jwt`), authors
  `@bridges/providers/index.ts`, sets `OAUTH_STRATEGY=local-provider` in
  `.env`, and regenerates GraphQL types. HR-BRIDGES-001 compliant: exports
  only Symbol tokens from `bridges.module.ts`.
- **`catalyst add` — `--force` / `-f` flag with skip-existing default.**
  Re-running `catalyst add` is now safe on projects that already have the BC
  installed: by default the copy step skips files that already exist,
  preserving any user customizations. The idempotent wiring step
  (`bridges.module.ts`, `.env`, `@bridges/providers/index.ts`) still runs
  regardless. Pass `--force` to re-copy and overwrite all existing BC source
  files. Unlike `catalyst generate`, `add` has no `.origin` reconciliation —
  `--force` is the explicit override mechanism. When files are skipped the
  command prints `⚠ Skipped N existing file(s). Re-run with --force to
  overwrite them.`

- **`excludedOperations` — `rest` and `graphql` layers, and six more operations
  in the path table.** A layer-qualified entry (`{ operation, layers }`) now
  accepts five layers: `rest` (REST controller and REST DTO), `graphql`
  (resolver and its SDL field), `app` (handler and service), `ui` (frontend)
  and `api`, which stays valid as the shorthand for `rest` plus `graphql`, so
  an existing `layers: [api, ui]` entry generates the same output for every
  operation whose artifact set did not change; `create` is the exception,
  because `api` now also drops its REST DTO. One
  transport of an operation can be retired while the other stays live, for
  example `{ operation: paginate, layers: [rest] }`. `find`, `findById`,
  `get`, `paginate`, `updateById` and `deleteById` now have their controller,
  resolver, handler and service in the path table, and the `create` entry
  gains its REST DTO under `rest`. The `createBatch` REST controller imports
  the `create` DTO, so excluding `rest` of `create` without `createBatch`
  fails at the consumer's type check. The `aurora-2.0` JSON schema accepts the
  new layer names. See the `excludedOperations` section of
  `catalyst-schema/types-reference.md`.

### Removed

- **Stale `iam` and `o-auth` standalone installers** (`installers/iam.ts`,
  `installers/o-auth.ts`) deleted. They targeted a pre-`auth-restructure`
  layout (`@app/modules/...`) that no longer exists and crashed on the first
  `ctx.sourceFile()` call. Their useful logic is absorbed into the new
  `identity` installer.
- **`installers/ms-entra-id.ts`**, an unreachable installer that targeted the
  same pre-restructure layout: no catalog entry named it and no template tree
  existed for it.

### Changed

- **Sheets commands: Google client stack upgraded, service account keys
  only.** `googleapis` moves from 171 to 190 and `google-auth-library` from
  10.5 to 11.3; both need Node.js >= 22, which the CLI already requires. The
  upgrade drops the deprecated `rimraf@5` and `glob@10` from the install.
  `GOOGLE_SERVICE_ACCOUNT` must now hold a key with `type: "service_account"`:
  a credential of another type (`authorized_user`, `external_account`) fails at
  authentication instead of being loaded. The variable and the README already
  asked for a service account key.
- **BREAKING — the CLI requires Node.js >= 22.** `engines.node` moves from
  `>=18.0.0` to `>=22.0.0` because the oclif family moves to its current major
  versions, which drop Node 18 and 20: `@oclif/core` 5, `@oclif/plugin-help` 7,
  `@oclif/plugin-plugins` 7, `@oclif/plugin-autocomplete` 4 (and, for
  development, `oclif` 6 and `@oclif/test` 5). `@oclif/core` 5 carries the
  PowerShell security fix of `@oclif/core` 4.13.4. Commands, flags and
  generated output do not change. Upgrade Node before you upgrade the CLI.
- **BREAKING — module files are `<module>.module.yaml`.** The CLI reads
  `blueprint/<bc>/<module>.module.yaml` only; a `<module>.aurora.yaml` is skipped
  and `loadSchema` names the new file in its error. `catalyst upgrade` renames
  every module file, rewrites the generated `@source` and `derived from` lines
  that name it and carries the lock hashes, then commits the migration. It
  refuses to run on a dirty tree. Editors lack schema validation for the new
  name until the SchemaStore catalog follow-up lands.
- **BREAKING — every emitted `@TenantConstraint` carries the relation contract
  options, and a `hasTenant: true` module that declares nothing rejects every
  relation.** The decorator of the `@api` controllers and resolvers (paginate,
  get, find, find-by-id, count, sum, max, min, update, update-by-id, delete,
  delete-by-id, and create where it emits the decorator) and of the
  `additionalApis` query and mutation emits `fieldSchema: <Aggregate>FieldSchema`
  (imported through the module's domain barrel), `allowedRelations: [...]`, the
  `queryStatementIndex` of its own signature (`null` when it has none) and, on
  `sum`/`max`/`min`, `aggregateFieldIndex: 0`. Together with the new core-back
  decorator, a tenant-scoped operation now answers 400
  `Errors.TenantScopeQueryRejected` to any `where`, `relations`, `order`,
  `aggregation` or aggregated `field` that crosses a relation not listed in
  `allowedRelations`, and to any key that names no field of the schema. A module
  that declares no `relationship.traversableInTenantScope: true` gets
  `allowedRelations: []`: after regenerating it, every relation in a query
  (including the `relations` its admin list loads) is rejected. Migration:
  declare `traversableInTenantScope: true` on the relationships the tenant-scoped
  screens traverse, regenerate with `--force` and reconcile the `.origin` files;
  hand-written `@TenantConstraint` call sites must pass `fieldSchema` and
  `queryStatementIndex`.
- **BREAKING — a generated `*.field-schema.ts` now lists `autoIncrement`
  properties (for example `rowId`) as a `readOnly: true` scalar entry with the
  declared type.** They were skipped before, so the field schema was missing a
  queryable column and a deny-by-default check had to reject it as an unknown
  key. The entry never lets a client write the property (`sanitizeRecord`
  rejects a present `readOnly` key with 400, so a payload that carried `rowId`
  now fails instead of passing) and does not change what a read returns. It
  applies to every module on its next regeneration.
- **BREAKING — a plain `excludedOperations` string now removes the `@app`
  handler and service of `find`, `findById`, `get`, `paginate`, `updateById`
  and `deleteById`, and the REST DTO of `create`; a `create` entry qualified
  with `api` or `rest` drops that DTO too.** Those operations had no
  entry in the path table, so excluding them as a plain string retired nothing
  in the backend; a plain string means every layer the operation has, and now
  those operations have `rest`, `graphql` and `app`. Migration: where another
  handler, a `@bridges` adapter or a seeder still imports the operation's
  service, replace the plain entry with the layers that keep `app`, for example
  `{ operation: findById, layers: [api, ui] }`. For `create`, keep
  `createBatch` excluded as well (its controller imports the `create` DTO), or
  exclude only `graphql`. Files that regeneration stops
  emitting are not deleted by the CLI; delete them by hand.

- **Frontend list and detail components, and their routes, follow the `ui`
  exclusion of `paginate` and `findById`.** `<MOD>_LIST_CONFIG` omits
  `queryPagination` and `<MOD>_DETAIL_CONFIG` omits `queryObject` when those
  reads are excluded, and the composables the components call require them.
  Now no list component is written (and the barrel exports none) when
  `paginate` is excluded for `ui`, and no detail component when `findById` is.
  Without `findById` every detail route goes too, `/new` included, the list
  loses its New and Edit affordances and, in `dialog` mode, falls back to the
  plain list composable and emits no form component. On regeneration, a list
  route the generator owns is removed when `paginate` becomes excluded, as the
  owned detail routes already were; a hand-written route at the same path
  stays. Files that regeneration stops emitting are not deleted by the CLI.

- **`catalyst generate` — TTY-aware `.origin` review.** After a run that
  produces one or more `.origin` files, `generate` now resolves an effective
  review mode: with no flag it auto-detects from the output stream —
  interactive walk-through when attached to a TTY (a human terminal), skip
  otherwise (agents, CI, pipes, redirected output). The new `--review` and
  `--no-review` flags force the mode on or off respectively and are mutually
  exclusive. **The automation contract is unchanged:** non-TTY runs and
  `--no-review` never prompt and still print the existing closing summary
  line. For humans this removes the need to run `catalyst origin review` as a
  separate step. The interactive walk-through is the same one `catalyst origin
  review` runs (shared `runReviewSession`); if you leave files pending, the
  closing summary is printed with the residual count. `--no-review` (removed in
  an earlier version) is re-introduced with these semantics.
- **BREAKING CHANGE — DB identifier naming.** The Sequelize model template
  now emits snake_case for every physical database identifier (`tableName`,
  `@Column({ field: ... })`, `@BelongsTo.foreignKey`, `references.key`,
  `@HasMany.foreignKey`, denormalized pivot `<singular>_ids`, `@Table.indexes`
  `fields:` / `name:`). TypeScript identifiers (property names, class names,
  method names) remain camelCase / PascalCase — the lower-case mapping happens
  exclusively in the `.eta` template via `it.fmt.toSnakeCase(...)`. YAML
  schemas (`*.aurora.yaml`) stay camelCase as the single source of truth and
  do NOT need rewriting. SQL emitted by Sequelize now runs without forced
  double-quoting in Postgres: `SELECT row_id, created_at FROM iam_tag`.

  **Excepción documentada:** `uniqueKey:` of `@BelongsToMany` pivots keeps
  the PascalCase `Uq01<PivotAggregate>` form. Alineación a snake_case
  diferida al follow-up `align-pivot-uniquekey-snake-case`.

  **Safety net upstream:** requires `@aurorajs.dev/core-back >= 1.2.0`, which
  configures `SequelizeModule.forRoot({ define: { underscored: true,
  freezeTableName: true } })`. Hand-authored models omitting `field:` will
  also map to snake_case automatically.

  **Migration for existing projects:** regenerating modules with the new CLI
  produces SQL incompatible with bases de datos previas (PascalCase tables,
  camelCase columns). Each consumer project must coordinate (a) regen + (b)
  un `ALTER TABLE ... RENAME` SQL migration durante una ventana de
  mantenimiento. La migration SQL queda fuera del scope del CLI y se trata
  en un proposal separado dependiente. Change: `adopt-snake-case-db-naming`.

- **BREAKING CHANGE** Decoupled `.origin` file review from
  `catalyst generate` and introduced the new `catalyst origin`
  subcommand. Two breaking surfaces:
  1. **The `--no-review` flag is removed from `catalyst generate`**.
     Passing it now produces an oclif "unknown flag" error. The flag
     was a half-measure that disabled the interactive review without
     providing any alternative tooling; with review fully decoupled,
     the flag has no meaning.
  2. **`catalyst generate` no longer triggers an interactive prompt
     at the end of the run**. After emitting files, `generate` logs
     a closing summary line naming the count of pending `.origin`
     files and exits. The yellow "ATTENTION" block, the inquirer
     file picker, the `code --diff` invocation, and the action menu
     are all removed from `generate`.
  This is a SemVer major release: the next published version MUST be
  `3.0.0`. Migration for AI/CI scripts: drop `--no-review`; the
  on-disk behaviour is unchanged for them. Migration for humans who
  used the walk-through: invoke `catalyst origin review` after
  `generate` — it provides the same interactive tree (inquirer +
  optional VS Code diff) and now also makes the verbs available
  individually for scripting. The contract is formalized in the
  `module-generation-cli` capability (change:
  `decouple-review-and-add-origin-subcommand`).
- Added the `catalyst origin` topic with six commands:
  `list`, `diff`, `accept`, `reject`, `ignore`, and `review`. The
  five non-`review` commands accept a `pathspec` argument (file,
  `.origin` path, or directory; absent = recursive cwd) and a
  `--json` flag for machine-readable output. All mutating verbs are
  idempotent on missing `.origin` (silent `noop` exit 0). `accept`
  is atomic via `fs.renameSync` on POSIX. The unified-diff output
  comes from the npm `diff` package — no shell-out to `git` or
  system `diff`, so the command works identically across Linux,
  macOS, and Windows. `origin review` is an interactive
  orchestrator that calls the same domain functions as the
  AI-facing verbs, guaranteeing single-source-of-truth behaviour.

- **BREAKING CHANGE** Renamed the CLI command `catalyst load` to
  `catalyst generate`. The old verb is removed outright — there is no
  alias, no deprecation warning, and no transitional period. Invoking
  `catalyst load …` after upgrading returns oclif's standard
  "command not found" error. This is a SemVer major release: the next
  published version MUST be `2.0.0`. Migration is a single
  search-and-replace in downstream scripts:
  `sed -i 's/catalyst load /catalyst generate /g' <files>` (or the
  equivalent for `aurora load `). All flags, positional arguments, and
  runtime behavior are preserved verbatim. The rationale (verb aligns
  with the user-facing outcome and with `frontend-module-generator`
  spec naming) and the contract are formalized in the new OpenSpec
  capability `module-generation-cli` (change:
  `rename-load-command-to-generate`).

- **BREAKING CHANGE — `catalyst add <package>`, one catalog, the `tools`
  package, and bounded contexts that no longer seed through IAM.**
  - `catalyst add back|front` is replaced by `catalyst add [PACKAGE]`
    (`--force`/`--verbose` keep their meaning). `back` and `front` are no
    longer accepted: they fail as an unknown package and the error lists the
    valid ones. **Migration:** `catalyst add back identity` and
    `catalyst add front identity` become a single `catalyst add identity`;
    likewise `catalyst add queue-manager`, `catalyst add authorization-code`.
    With no argument the command prompts once from the catalog.
  - One package catalog replaces the two. Each package declares the halves it
    installs (`authorization-code`: backend only; `identity`, `queue-manager`
    and `tools`: backend and frontend), and one invocation installs every
    declared half, backend first. Workspaces are validated before anything is
    copied, so a wrong working directory leaves `backend/` and `frontend/`
    untouched.
  - New `tools` package (key-value, procedures, migrations, custom fields),
    installable on an application without identity.
  - `identity` now installs `tools` as a third member, on both halves, because
    `o-auth` reads the `tools` key-value store at runtime. Installing `tools`
    and then `identity` converges on one wiring.
  - The generator no longer emits `<bc>.seeder.ts`. The generated bounded
    context module provides a `BoundedContextDeclaration` (from
    `@aurorajs.dev/core-back`, `>=4.5.0`) built from its `<bc>.seed.ts`, and
    IAM collects the declarations at boot. Existing `<bc>.seeder.ts` files are
    not deleted by `catalyst generate`; delete them by hand.
  - The `IAM_BOUNDED_CONTEXT_SEEDER` and `IAM_PERMISSION_SEEDER` bridges are
    gone from the `iam` package, and `@bridges/providers/index.ts` is now
    extended by each installer instead of rewritten.

### Fixed

- Frontend codegen: emit one-to-one relations as GraphQL subfield blocks;
  null-safe column accessor; HasOne navigation excluded from FormGroup.
  Both YAML shapes are now handled symmetrically:
  - **HasOne navigation** (`type: relationship` + `one-to-one` + no `field`):
    `<module>.graphql.ts` `fields` constant emits a `<navAlias> { id rowId ... }`
    block (no scalar leaf); `<module>.columns.ts` emits a column with
    `accessorFn: (row) => row.<nav>?.<displayField> ?? ''` and
    `relation: { association: '<nav>' }`; `<module>-form.component.ts`
    excludes the navigation from the `FormGroup`.
  - **BelongsTo** (`type: id` + `one-to-one` + `field`): both the FK scalar
    AND the navigation block are emitted in `fields`; the column uses
    `accessorKey` dot-path identical to many-to-one; the FK control stays in
    the `FormGroup`. Fixes the `ScalarLeafsRule` validation failure on
    `findByIdQuery`/`updateByIdMutation` for aggregates with one-to-one
    relations (surfaced on `o-auth/access-token`'s `refreshToken`). Consumer
    repos with manually-patched generated files for one-to-one aggregates
    will now converge to the same correct shape on next regen.

- Sequelize repository generator: `createdAggregateHook` now guards
  many-to-many payload fields with `Array.isArray()` before accessing
  `.length`. Previously, POST/create requests that omitted optional m2m
  arrays (e.g. `roleIds`, `tenantIds`) crashed the post-insert hook with
  `TypeError: Cannot read properties of undefined (reading 'length')`,
  surfacing as HTTP 409 Conflict with a misleading message despite the
  aggregate being persisted. The fix aligns the guard style with the
  already-correct `updatedByIdAggregateHook` in the same file. Regenerate
  all aggregates that declare `relationship.type: many-to-many` in their
  YAML (`catalyst load back module --name=<bc>/<mod> --force`) to pick up
  the fix — affects `iam/account`, `iam/role`, `iam/permission`,
  `iam/tenant`, `kitchen-sink/my-module`, `o-auth/application`,
  `o-auth/client`, and any other aggregate with m2m relationships.

- **[SECURITY / P0]** Generated `*.field-schema.ts` now emits `relation`
  entries derived from the `relationship` blocks declared in
  `*.aurora.yaml`. These entries activate the recursive pipeline introduced
  in `@aurorajs.dev/core-back@1.1.0` (`formatRecord` / `sanitizeRecord`),
  closing the P0 security hole where `include`-loaded relations with
  sensitive fields (e.g. `user.password`, `account.accessToken`) leaked raw
  values to the client because their schemas were never traversed.

  **Consumer action required after upgrading the CLI:**
  1. Ensure `@aurorajs.dev/core-back@>=1.1.0` is installed in the consumer
     project (older versions ignore `relation` entries silently — the fix
     stays inert).
  2. Run `catalyst generate` to regenerate all `*.field-schema.ts` files.
     Files marked as user-modified produce `.origin` files per the standard
     flow; review the merge manually.
  3. Redeploy the backend. The fix activates at request-time only — no
     migrations needed.

  See `openspec/changes/archive/<fecha>-emit-relation-field-schema-entries/`
  for the full design, audit of 63 real YAMLs, and the test matrix.

### Added

- New public helpers in `src/generator/domain/property-mappers.ts`:
  - `buildFieldSchemaEntries(properties): FieldSchemaEntry[]` — discriminates
    between shape 1 (FK scalar with `relationship`, dual emission) and
    shape 2 (`type: 'relationship'`, single emission). Validates YAML (throws
    on invalid cardinality combinations and alias collisions). Applies the
    `relationship.field` fallback to the property name minus `Id` suffix.
  - `buildFieldSchemaImports(entries): ImportStatement[]` — produces
    deduplicated `@app/<modulePath>` imports (closest-to-root convention)
    feeding `it.gen.importManager()`.

### Changed

- `src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta`
  refactored to iterate over `buildFieldSchemaEntries()` instead of inline
  property filtering. Relation entries serialize as
  `{ name, type: 'relation', cardinality, target: () => <Target>FieldSchema }`
  with the thunk breaking import cycles at runtime.

### Compatibility notes

- The CLI itself does NOT depend on `@aurorajs.dev/core-back`; it only emits
  code that references the package. The version requirement above is a
  consumer-side runtime constraint.
- Regeneration produces diffs only in `*.field-schema.ts`. No other
  generated output is affected.
- Consumers that do not regenerate after the CLI upgrade continue working
  with the legacy (non-recursive) pipeline — they lose the fix but nothing
  breaks.

### Fixed

- **[BREAKING] `additionalApi` name collision now fails generation instead of
  silently overwriting an operation.** Every `additionalApi.path` is run
  through the same class-name formula the standard ten operations use
  (`PascalCase(bc) + PascalCase(action) + PascalCase(segments)`). If the
  derived name collides with a standard operation's own generated class OR
  with another `additionalApi` declared on the same aggregate, `catalyst
  generate` now aborts before writing any file, naming the offending
  aggregate, the colliding `additionalApi.path`, and the standard/`
  additionalApi` name it collides with. **Remedy:** rename the offending
  `additionalApi.path` so its derived class name is unique within the
  aggregate. A repo-wide sweep of every `*.aurora.yaml` in this monorepo
  found zero latent collisions (see `openspec/changes/harden-generator-
  emission-contract/tasks.md`, task 1.1) — this is breaking only for an
  external consumer YAML that happens to declare a colliding name.

- **[BREAKING] `getRaw` on an aggregate with a masked (`secret`/`password`)
  property now fails generation instead of emitting an unformatted read
  path.** `@Format` masks a field only when the OUTPUT row key literally
  equals the `FieldSchema` entry's name (`if (!(field.name in result))
  continue;`) — an **aliased** projection in the caller's raw SQL (`SELECT
  token AS t`) walks straight past the decorator with no masking and no
  warning; a non-aliased one is still masked normally. Because `getRaw`
  takes caller-supplied SQL the generator does not parse, it cannot decide
  which shape a given call will use, so it cannot make `@Format` the
  guarantee here (unlike the Query DSL, where `masked-property-query-guard`
  closes the same alias-oracle class by rejecting the reference outright).
  The refusal IS the guarantee: `catalyst generate` now aborts before
  writing any file, naming the aggregate, the masked property, and the
  remedy. **Remedy:** add `getRaw` to the aggregate's `excludedOperations`,
  or drop the masked (`secret`/`password`) type declaration if the property
  was never meant to be masked. Non-breaking in this repository: all four
  aggregates that declare a masked property (`iam/user`,
  `o-auth/application`, `o-auth/access-token`, `o-auth/refresh-token`)
  already exclude `getRaw`.

  The refusal also runs over every many-to-many **pivot** module the
  aggregate declares (`relationship.pivot`) — a pivot emits its own full
  module, including its own `getRaw`, and the original guard's single call
  site (the owning aggregate's schema) never inspected it.

  **Residual, not fixed here:** `getRaw` accepts arbitrary SQL scoped to the
  connection, not to one aggregate's table — a `getRaw` left enabled on
  ANY other module can still join or subquery into a masked table's
  underlying columns. Excluding `getRaw` per masked aggregate closes the
  generated-surface path for that aggregate; it is not a database-wide
  guarantee that no `getRaw` anywhere can read a masked column.

- **[BREAKING] A masked (`secret`/`password`) property combined with
  `isI18n: true` now fails generation instead of silently shipping an
  unmasked field.** Under the embedded i18n strategy `makeScalarEntry`
  re-types the property's `FieldSchema` entry to `jsonb`, so it no longer
  matches `MASKED_PROPERTY_TYPES` and `@Format` stops masking it — the
  declaration says the value is secret and every read returns it in clear,
  with no warning anywhere. Nothing rejected the combination before. The
  combination is also semantically empty: a per-locale secret has no meaning
  the type system can honour. `catalyst generate` now aborts before writing
  any file, naming the bounded context, the module, the property and its
  masked type. **Remedy:** drop `isI18n` from the property, or drop the
  masked type if the value was never meant to be masked. Non-breaking in
  this repository: a sweep of all 77 `blueprint/**/*.aurora.yaml` files (90
  module documents, own and pivot properties) found zero offenders. Like the
  `getRaw` refusal, it runs over every many-to-many pivot module the
  aggregate declares.

- A masked (`secret`/`password`) property's GraphQL SDL output field is now
  emitted nullable, with an explanatory doc-comment ("Always masked to
  `undefined` by `@Format` on read — declared nullable here to tolerate
  that."). Previously a non-nullable masked property (e.g. `iam/user`'s
  `password`) produced a `!` field the runtime could never actually satisfy
  once `@Format` masks it to `undefined`, a latent `GraphQLError:
  Cannot return null for non-nullable field` waiting for the first read.
  Non-breaking; visible in the diff on the next regen of any aggregate with
  a masked property. A consumer who hand-patched the field nullable already
  will find the `.origin` proposal converges with their patch.

- A relation column (FK owner, HasOne navigation, or many-to-many) whose
  resolved `displayField` is NOT text-shaped (`varchar`/`text`/`char`/`enum`
  — `enum` is emitted as a Postgres `varchar` column, `iLike` works against
  it like any other varchar — or the masked-on-read text clones —
  everything else: `id`/uuid, numeric, boolean, date/time, …) is now
  emitted WITHOUT `searchable`/`filterable`.
  The search box and filter UI both build a bare `iLike` predicate, which
  Postgres rejects against a non-text column (`42883`, `operator does not
  exist: uuid ~~* unknown`) — measured on `access-token.columns.ts`'s
  `refreshToken.id` column after `refresh-token`'s `displayField` moved off
  a masked property. The column itself is unchanged otherwise: still
  emitted, labelled, `sortable` where it already was, `exportable`. Non-
  breaking; visible in the diff on the next regen of any relation column
  labelled by a non-text target. A consumer who hand-patched this already
  (as `access-token.columns.ts` was) will find the `.origin` proposal
  converges with their patch byte-for-byte.

- An emitted file that imports a `@api/graphql` type whose sole declaring
  artifact (the aggregate's own GraphQL SDL) this run excluded via
  `excludedFiles` is now REPORTED as a declared-surface obligation — module,
  excluded artifact, importing file, imported type — instead of failing
  silently at compile/runtime with no diagnostic pointing at the cause. The
  import and the file are still emitted (the generator cannot know whether a
  hand-maintained replacement declares the type, so it does not abort and
  does not skip the import). Per-occurrence detail under `--verbose`; the
  count is always printed in the closing summary. Non-breaking.

- **`saveLockFiles` now MERGES a run's rendered entries into the lock it
  loaded instead of replacing the whole `files` array.** Any path the run
  did NOT render — a file excluded via `excludedOperations`, or a bounded-
  context file only ever patched in place by `CodeWriter` (e.g.
  `<bc>.seed.ts`) — silently disappeared from the lock under the old
  replace semantics; the NEXT regen then read the missing entry as
  "unmodified" and overwrote the file with no `.origin` and no warning.
  Measured on 2026-09-02: five entries vanished on every
  `o-auth/access-token`/`o-auth/refresh-token` regen. An entry for a path
  not rendered this run is now preserved verbatim UNLESS its file no longer
  exists on disk, in which case it is dropped. Non-breaking; existing lock
  files gain no new entries on their own — only future drops are prevented.

- **Every in-place `CodeWriter` patcher honors the `// ignored file` sentinel
  and logs its own effective mutations.** Previously only `file-writer.ts`'s
  full-file writes respected the sentinel (the declarative per-file opt-out
  from `catalyst generate` touching it again); the 17 `CodeWriter` patcher
  methods — fifteen ts-morph, two direct JSON rewrites — covering routes,
  navigation, translations, icon aggregators, the per-BC Drizzle/field-schema
  registries and BC seed files ignored it outright and silently overwrote
  hand-edited files, no `.origin`, no warning. Two shapes now, decided by
  whether the target file can function without the entry:
  - **FULL-REWRITE patchers** keep the sentinel's original meaning: skip
    silently. Only the icons aggregator
    (`<bc>-icons.providers.ts`) is literally a full rewrite; the rest —
    bounded-context routes, `navigation-data.ts`, `nav-main.ts`, the
    translation JSONs — are additive upserts or set reconciliation over a
    file the generator shares with hand-written entries. What unites them is
    not the write shape but the consequence: a module still WORKS without
    the entry (a missing route is a dead link, a missing translation key
    renders the key), so "this file is mine now" is a coherent opt-out.
  - **REQUIRED-APPEND patchers** — SEVEN targets, the ones whose entry a
    module cannot function without: BC seed permission blocks
    (`<bc>.seed.ts`), the per-BC `<bc>.relations.ts` Drizzle upsert, the
    `auroraDrizzleSchema` and `auroraFieldSchemas` registry entries, the
    module's resolver/controller registration in `@api/<bc>/<bc>.module.ts`,
    the `<Bc>Module` import in `app.module.ts`, and the
    handler/service/repository registration in `@app/<bc>/index.ts` — FAIL
    the run instead of skipping, with an actionable error naming the file,
    what it needed to append, and the remedy. Silently skipping an append a
    module needs to function was never an acceptable outcome: without the
    seed block every `@Auth`-guarded endpoint is unreachable; without the
    `@api` module registration the app boots fine and every endpoint is
    simply absent; without the `@app` barrel entry NestJS DI fails at boot.

    The hard stop fires only when the append is genuinely DUE. A module
    whose entry is already present and byte-correct regenerates against an
    adopted file silently — the sentinel is not a blanket veto on the file,
    and `catalyst origin ignore` on a REQUIRED-APPEND target does not opt it
    out, it aborts generation for every module of that bounded context that
    still needs an entry.

  Every effective patch is logged `[FILE PATCHED] <path>` (per-file detail
  gated by `--verbose`; the COUNT is always in the closing summary), every
  skipped ignored file `[IGNORED FILE] <path>`, both through the run's
  injected logger (never a raw `console.log`), and `catalyst generate`'s
  closing summary reports both counts — patched files, and (when nonzero) "N
  ignored file(s) skipped."

  A run that ABORTS on the hard stop now still persists the module lock and
  prints `[PARTIAL EMISSION]`, naming how many files the earlier steps had
  already written. Without it the lock kept the previous hashes while the
  files on disk were new, and the next `--force` regen proposed a bogus
  `.origin` for every one of them.

  Also fixed in the same pass: the "effective mutation" comparison itself
  compared a ts-morph re-print (or an unsorted JSON candidate) against the
  RAW on-disk text, which differs from Prettier-formatted disk content by
  construction — every patcher run reported a mutation and logged a write
  even when nothing semantically changed. The write candidate is now run
  through the same Prettier path before comparing, and navigation JSON is
  compared by content rather than by re-sorting keys the file never had
  sorted, so a second, idempotent run reports zero patches.

  Non-breaking for FULL-REWRITE targets (same skip behavior, now logged
  through the shared sink). **BREAKING** for the seven REQUIRED-APPEND
  targets: a project carrying the sentinel on any of them now aborts
  generation for a module that needs to append to it, instead of silently
  succeeding with the entry missing.

- **`catalyst add <package> --force` overwrites an existing bounded-context
  seed, and always did.** Unrelated to the sentinel work above, but easy to
  mis-read out of it: `add`'s copy step is a plain `copyDirRecursive`, which
  consults neither `AVOID_OVERWRITING_FILES`, nor the module lock, nor the
  `// ignored file` sentinel. Without `--force` it skips every file that
  already exists (and reports the count); WITH `--force` it copies the
  scaffold's `<bc>.seed.ts` straight over the consumer's, permissions and
  all. It never honoured the sentinel, so removing the markers from the
  three shipped seeds did not open this route — but do not read "nothing can
  overwrite the seed" out of the entry above. `catalyst generate` cannot;
  `catalyst add --force` can.

- **No dead `Router` injection, no inert dialog.** In `view` mode,
  `<mod>-list.component.ts` previously always imported and injected
  Angular's `Router`, even when no emitted route actually consumed it — the
  import/injection is now conditional on at least one emitted route using
  it. In `detailMode: dialog` with both `create` and `updateById` excluded
  (no operation left that opens the dialog), the generator no longer emits
  the dialog, its open/closed state, `onDialogSave()`, or the embedded
  form — the list component consumes `useGraphqlList` exactly like a module
  with no detail view at all. Non-breaking; visible only on regen of a
  module already in one of these shapes.

- **The `features/index.ts` barrel no longer `export *`s a `<mod>-form.component.ts`
  the generator did not write.** `front.handler.ts` already stopped WRITING the form
  component when `front.detailMode: dialog` has both `create` and `updateById`
  excluded — no affordance left to open the dialog it would be embedded in (see
  "No dead `Router` injection, no inert dialog" above) — but the barrel template kept
  deciding independently, from the module's own `excludedFiles` only, so it never
  learned about that dynamic condition. A module hitting this shape got a barrel
  exporting a nonexistent file and failed to compile. Both decisions now go through
  ONE shared predicate (`isFormComponentEmitted`), so they cannot diverge again.
  Non-breaking; a consumer regenerating an existing module in this shape will see
  the barrel's `export *` line disappear — if a hand-written `*-form.component.ts`
  is still sitting on disk from before this fix and nothing else references it, it
  is now dead code and should be deleted.
