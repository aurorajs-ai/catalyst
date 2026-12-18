# Design

## Context

See `proposal.md` for the motivation. Current state that shapes the approach, measured in this
worktree:

- `AuditingRunner.create(...)` (`packages/core-back/src/domain/persistence/auditing-runner.ts`) is a
  synchronous `void` port called by `DrizzleAuditingAgent.registerSideEffect`
  (`infrastructure/persistence/drizzle/drizzle-auditing-agent.ts:113`) AFTER each write, from
  `registerAudit` in both repository bases (`drizzle-catalyst.repository.ts:814`,
  `drizzle.repository.ts`). Whether a write is audited is decided at runtime by the caller passing
  `repositoryOptions.auditing` (an `AuditingMeta` built by the `@Auditing()` decorator in generated
  resolvers and controllers).
- Its only binding is a no-op (`backend/src/@aurora/shared.module.ts:34-35`, and the scaffold copy).
- 112 generated repositories inject `auditingRunner: AuditingRunner` unconditionally; 542 generated
  transport files carry `@Auditing()`; no hand-written transport does. About 120 hand-written files
  pass `repositoryOptions: { auditing: null }` or read `auditing` (adapters, seeders, specs).
- Transactions are explicit: `getConnection(options)` returns `options.transaction ?? this.db`
  (`drizzle-base.repository.ts:90`). Most generated handlers open none. The m2m link writes of a
  parent repository insert and delete pivot rows directly, outside the pivot's repository.
- `RequestContext` (P1) exposes `actor`, `impersonatedBy`, `tenants` (array) and `correlationId`, and
  throws `RequestContextNotOpenError` outside a context. Seeders, `onApplicationBootstrap` hooks and
  the REPL run without one (`packages/core-back/src/domain/request-context/README.md`, "Not covered").
- The CLI already knows the masked types at generation time (`isMaskedReadProperty`,
  `packages/cli/src/generator/domain/property-predicates.ts:70`); the runtime knows them through
  `MASKED_PROPERTY_TYPES` (`masked-property-registry.ts:15`), already including `encrypted`.
- The `auditing` bounded context is blueprint-only. The packages form a graph rooted at `tools`
  (`identity` requires `tools`; every other framework package requires `identity`), and `tools`
  itself ships audited modules (`key-value`, `mailbox`, `custom-field-*`). The scaffold build check
  (`scaffold-build-check.yml`) installs packages one by one and loads the backend module graph after
  each.

## Goals / Non-Goals

**Goals:**

- A write and its audit record commit or roll back together, for every caller of an audited
  repository.
- The decision to audit, and what is hidden, lives only in the YAML; the generated repository is the
  only place that carries it at runtime.
- A missing piece of wiring fails visibly (DI error at boot, `RequestContextNotOpenError` at write),
  never silently.

**Non-Goals:**

- Rollback of recorded changes, tags, operation grouping (`operationId`/`operationSort`) and the
  request capture of the legacy record: none has a present need.
- Auditing writes that bypass the repository (raw SQL, `db.execute`, triggers). The audit covers
  repository writes; raw writes are the developer's responsibility (golden rule 1).
- Partial masking (last four digits). The list form leaves room for it.
- HTTP communication monitoring (P3) and the `http-communication` module.

## Decisions

### D1 — Same-transaction guarantee: the repository opens a transaction when the caller did not

An audited write runs through one base-repository helper (in `DrizzleRepositoryBase`, shared by
`DrizzleCatalystRepository` and `DrizzleRepository`): if `repositoryOptions.transaction` is present it
is reused as is; otherwise the helper wraps the pre-read, the write, the `*AggregateHook` call (m2m
link writes) and the audit insert in `this.db.transaction(tx => ...)`, threading `tx` as
`options.transaction` to every step. Non-audited repositories keep today's path with no transaction.

- *Why not reuse a savepoint:* Drizzle's `tx.transaction()` opens a SAVEPOINT; nesting one inside a
  caller transaction would let the caller swallow an audit failure and commit the entity change
  without its record. Joining the caller's transaction makes an audit failure abort the whole unit.
- *Why not an ambient transaction (AsyncLocalStorage):* the project threads transactions explicitly
  and `RequestContext` deliberately does not carry one (`request-context.ts:100-104`); adding one is
  an architectural change of its own.
- *Why not an outbox / after-commit write:* it reintroduces the legacy defect (a record without its
  change, or a change without its record) unless a second delivery mechanism is built.
- Every read the helper performs inside the transaction uses `tx`, never `this.db`: a read on the
  base connection while the transaction holds another one is the pool-starvation pattern already
  measured in this project (memory "Pool y concurrencia de pg").
- `AuditingWriter.write(records, { transaction })` is `async`; the agent awaits it.

### D2 — Port shape: `AuditingWriter` persists; the agent builds the record

`AuditingWriter` (abstract class in `packages/core-back/src/domain/persistence/`, HR-PORTS-001)
exposes one method, `write(records: AuditingRecord[], options: { transaction }): Promise<void>`.
`AuditingRecord` is a core-back type holding the columns of D5. `DrizzleAuditingAgent` builds the
records (delta, exclusion, masking, identity from `RequestContext`) and calls the writer. The adapter
only inserts, so masking cannot be skipped by a second implementation of the port.

- *Alternative:* pass raw rows to the writer and mask in the adapter — rejected: every adapter would
  have to re-implement the masking, and a forgotten one leaks secrets.

### D3 — How a repository knows it is audited: generated configuration, writer injected only then

The template emits, only when `auditing.isActive: true`, a constructor parameter
`auditingWriter: AuditingWriter` and an assignment
`this.auditing = { writer, excludedFields: [...], maskedFields: [...] }`. The base exposes
`protected auditing?: RepositoryAuditing`. The audited path runs exactly when that property exists,
which is a generated declaration, not a runtime guess, so it is not a safety net (golden rule 2): a
module declared audited whose writer is not bound fails DI at boot.

`maskedFields` in the generated configuration is the declared list plus every `secret`, `password` and
`encrypted` property, minus `excludedFields`, computed by the CLI with `isMaskedReadProperty`
(generation-time precedent: masked-property i18n check in `back.handler.ts`).

- *Alternative:* resolve masked types at runtime from the masked-property field-schema registry —
  rejected: two sources for one decision (YAML lists in the repository, types in a registry populated
  elsewhere), and an aggregate missing from the registry would leak. The generated list is visible in
  the repository file and is regenerated with the YAML, which is the contract.
- The i18n and custom-field-value companion repositories receive the same declaration as their
  module (same YAML, same aggregate; not an inference across entities). The custom-field-value
  `valueEncrypted` column is `encrypted`, so it is always masked.
- Parent repositories whose pivot declares `auditing.isActive: true` get the pivot's configuration
  as a second generated constant and record their link inserts and deletes through the same helper
  (`BULK_CREATED` / `BULK_DELETED`, model name = pivot aggregate). The parent opens or joins a transaction whenever any of its pivots is audited, even if the parent
  itself is not, and writes no records of its own: the generated parent declares `hasAuditedPivots`
  (golden rule 1: the pivot's declaration is honored regardless of the parent's).

### D4 — Record granularity and delta

One record per affected row for every event; `auditableId` = the row's `id` (null for composite-key
pivots, whose keys appear in the values). Bulk update and delete keep today's per-row emission and
switch their event to `BULK_UPDATED` / `BULK_DELETED`; bulk insert moves from one array record to one
record per row. `RESTORED`/`BULK_RESTORED` are dropped from `AuditingSideEffectEvent`: there is no
soft delete (DELETE is real) and nothing emits them.

The delta is per column: a column whose value differs by deep equality appears whole on both sides.
This is the `Obj.diffAtomic` comparison (HR-PERSISTENCE-001 governs objects handed to a write and
allows `Obj.diff` for reports; it is not violated, but `Obj.diff` fragments of a jsonb column cannot
be masked per column nor read by a person). `CREATED`/`BULK_CREATED`/`UPSERTED` carry the full row as
`newValue`; `DELETED`/`BULK_DELETED` the full row as `oldValue`; `UPSERTED` has no pre-read, so
`oldValue` is null (adding a pre-read to every upsert has no present need). An `UPDATED` whose delta
is empty after exclusions writes nothing.

Masking applies after the delta is computed on the stored values: a masked column that changed appears
as `"[masked]"` on both sides; an unchanged one does not appear.

### D5 — The record: rework `side-effect` into `data-change`

The module is renamed `side-effect` → `data-change` (aggregate `AuditingDataChange`, table
`auditing_data_change`). No table, code or data exists under the old name, so the rename is free, and
"side effect" will be ambiguous once P3 records HTTP calls. Columns: `id`, `rowId`, `event` (enum of
D4), `modelPath`, `modelName`, `auditableId` (id, nullable), `oldValue`, `newValue` (jsonb, nullable),
`actorKind` (enum `ACCOUNT | SYSTEM | ANONYMOUS`, nullable for a context without actor), `actorId`
(varchar, nullable — a system actor's id is a name, not a uuid), `impersonatedBy` (id, nullable),
`tenantIds` (array of id, NOT NULL, default empty array — a NULL element inside `uuid[]` breaks the
GraphQL list type), `correlationId` (varchar), `createdAt`. Dropped: `tags`, `operationId`,
`operationSort`, `accountId`, `email`, `ip`, `method`, `baseUrl`, `params`, `query`, `body`,
`userAgent`, `isRollback`, `rollbackSideEffectId`, `updatedAt`, `deletedAt`, the `rollback`
additional API. The mandatory `updatedAt`/`deletedAt` of the schema skill are omitted on purpose: an
immutable record is never updated; this is stated in the module description.

The module declares no `auditing` block (it must not audit its own inserts) and `hasTenant: false`.
`excludedOperations` lists every write operation plainly (`create`, `createBatch`, `update`,
`updateById`, `upsert`, `updateAndIncrement`, `delete`, `deleteById`) plus the aggregations it does not
need (`count` stays for the list, `sum`, `max`, `min`, `getRaw` are excluded). The read-only contract
rests on `excludedOperations`, as in `tools/assistant-usage`; properties are NOT `readOnly: true`,
because the generator then emits empty GraphQL inputs (a schema syntax error). The composite index `(modelName, auditableId, createdAt)` is declared in the YAML on
`modelName` with `index: index`, `indexFields: [modelName, auditableId, createdAt]` and an explicit
`indexName` (`auditing_data_change_model_auditable_created`), the existing composite-index grammar
(`blueprint/tools/assistant-usage.module.yaml:33`). `createdAt` keeps its own index for the purge's
range scan. `blueprint/auditing/CONTEXT.md` is
rewritten to the present state (no rollback, no reprocessing claims for this module).

### D6 — Where the writer adapter lives and how it is bound

The adapter `AuditingDataChangeWriterAdapter` lives in
`backend/src/@bridges/auditing/data-change/adapters/` and inserts through the generated
`AuditingDrizzleDataChangeRepository.insert(records, { insertOptions: { transaction } })` — the
repository's own write method stays in `@app` (only the API and UI layers are excluded). It is
registered by a bridges provider (`@bridges/providers/auditing-data-change-writer.bridge.ts`,
`provide: AuditingWriter`) in the global `BridgesModule`, so every bounded context's repository
resolves it (HR-BRIDGES-004, HR-PORTS-001). The `AuditingWriter` binding and export are removed from
`SharedModule` (monorepo and scaffold template); `AuditingRunnerDisabledImplementationService` is
deleted, with no replacement: a project that installs an audited module without the auditing bounded
context fails at boot naming the missing provider.

### D7 — Distribution to scaffolded projects: the `auditing` bounded context ships inside `tools`

Because `tools` (the root of the package graph) ships audited modules, the auditing bounded context
must be present wherever `tools` is. Decision (confirmed by the owner): the `auditing` bounded context (backend `@app`,
`@api`, `@bridges`, frontend app) ships inside the `tools` package manifest
(`blueprint/packages/tools.yaml`), which already groups platform tooling and owns key-value, so the
retention key and the writer binding stay intra-package and no package cycle appears. No new
`auditing` package is created.

- *Alternative A:* a new `auditing` framework package required by `tools` — rejected as stated
  because `auditing` reads its retention from `tools` key-value, which would make the two packages
  require each other.
- *Alternative B:* keep a scaffold binding that throws on the first audited write — rejected: every
  project would fail on its first account creation.
- The decision changes the public package surface; the owner confirmed it: `tools` repositories
  inject `AuditingWriter` and the retention reads a `tools` key-value, so a separate package would
  form a requires-cycle.

### D8 — Read access: one permission, no tenant scoping

Reads require the generated permission `auditing.dataChange.get`, seeded like any module permission
and granted to administrators only. The module is `hasTenant: false`: audit is an administrative tool,
and system writes have no tenant, so a tenant-scoped read (fail-closed on empty `dTenants`) would hide
them. `tenantIds` stays as filterable data. A future per-tenant audit view is a separate declaration.

### D9 — Retention purge

Key `auditing.retentionDays` (`NUMBER`, value `365`, fixed UUID) is declared in
`backend/src/@app/auditing/auditing.seed.ts` and seeded by `backend/src/@api/auditing/auditing.seeder.ts`
through `TOOLS_KEY_VALUE_SEEDER` with `conflictUpdateFields` omitting `value`. The purge service
(`backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.ts`)
runs `@Cron` daily under `@WithSystemContext('auditing.data-change-retention')`, reads the key through
`TOOLS_KEY_VALUE_CONFIG` BEFORE opening any transaction, refuses a value that is not an integer ≥ 1,
then loops: each batch is its own transaction that takes `pg_try_advisory_xact_lock(<id>)` (stop if
not acquired) and runs
`DELETE FROM auditing_data_change WHERE id IN (SELECT id FROM auditing_data_change WHERE created_at < $cutoff ORDER BY created_at LIMIT $batch)`
with bound parameters through the Drizzle `sql` template, until a batch deletes fewer rows than the
batch size. No `RETURNING`; only `rowCount` is read. Batch size: 5000 (constant).

- *Why one transaction per batch:* a single transaction over the whole backlog holds row locks and WAL
  until the end; per-batch transactions keep each one short, and the deletes are idempotent if another
  instance takes over between batches.
- The repository's `delete` is not used: it returns the deleted rows (`.returning()`), i.e. loads them.
- Cites the future rule declared in the proposal; mirrors `BR-TOOLS-ASSISTANT-CONVERSATION-001`
  semantics (which accepts `0`; here `0` deletes nothing because a zero-day retention would empty the
  audit log, and the rule for this aggregate states `≥ 1`).

### D10 — Identity and boot-time writers

The agent reads `RequestContext.actor`, `impersonatedBy`, `tenants` (copied into a new array) and
`correlationId`. Outside a context the read throws `RequestContextNotOpenError` before the transaction
opens, so nothing is written (golden rule 2). Boot-time code that writes audited entities (the
hand-written seeders under `@api/*/*.seeder.ts` and `@app/*/shared/services/*.seeder.ts`, and the
registrar adapters) opens a system context with `RequestContext.run` and a declared system actor
(`<bc>.seeder`), fixed where the failure is born. The set is measured by booting the e2e app after the
change, not guessed.

### D11 — YAML contract and its validation

`auditing: { isActive, excludedFields?, maskedFields? }` on modules and pivots (spec
`module-generation-cli`). `schema-loader.ts` drops `hasAuditing` from the required list, rejects it if
present (message naming the new shape), validates the block, and checks each listed name against the
definition's column properties. `model.ts` replaces `hasAuditing: boolean` with
`auditing?: { isActive: boolean; excludedFields: string[]; maskedFields: string[] }`;
`buildPivotSchema` copies it. Sheets keep one checkbox column mapped to `auditing.isActive` and
preserve the lists on pull. JSON schema: new major `aurora-3.0.json` in the separate `schema`
repository (the removal of a key is breaking), catalog updated, SchemaStore PR opened from there.

Migration of the YAMLs: `hasAuditing: true` → `auditing:\n  isActive: true`; `hasAuditing: false` →
key removed. Two migrated modules also declare masked fields to keep active rules true:
`tools/key-value` → `maskedFields: [value]` (`BR-TOOLS-KEY-VALUE-001`: a `SECRET` row keeps its
ciphertext in the plain `value` column) and `tools/webhook` → `maskedFields: [secret]` (`varchar`
secret; the PRD lists it among the legacy leaks). Every other audited secret is already typed
`secret`/`password`/`encrypted` (measured by scanning the 85 audited YAMLs).

### D12 — Removal of `@Auditing()` and `AuditingMeta`

`auditing.decorator.ts`, `AuditingMeta`, `AuditingAccount` and `RepositoryOptions.auditing` are
deleted from core-back. The resolver and controller templates stop emitting the parameter. The
type checker then lists every hand-written reference (`repositoryOptions: { auditing: null }`,
`handlerMeta.repositoryOptions.auditing`), and each is removed — no compatibility alias.

### D13 — Rollout of the regenerated repositories

`pnpm cli:build`, then `catalyst generate back module --name=<bc>/<module> --force` for every module
of every bounded context, then `catalyst generate front module` for `auditing/data-change`. Each
`.origin` is reconciled one file at a time (`.claude/skills/catalyst-cli/SKILL.md`): hunks about the
writer, the audit configuration and `@Auditing` removal are relevant; any other hunk is drift and is
left out. The three bounded-context files without a lock (`<bc>.seed.ts`, `<bc>.navigation.ts`,
`<bc>-icons.providers.ts`) are reverted unless the change is the auditing module's own. Package-owned
bounded contexts are regenerated the same way in the monorepo, then the packager mirror is
regenerated (`node scripts/packager/publish.mjs`).

### D14 — Test strategy and runners

- core-back (supervised-only path, shaped in an interactive session): unit tests of the agent (delta,
  exclusion, masking, identity, per-row events) and of the repository helper (reuses the caller
  transaction, opens one otherwise, writer failure aborts the write, outside-context failure writes
  nothing) with a fake writer and a fake connection. Runner: `pnpm --filter @aurorajs.dev/core-back test`.
- CLI: TDD on the loader (block parsing, legacy rejection, list validation) and on the `.eta`
  templates (audited vs non-audited repository, merged masked list, pivot link recording, transports
  without `@Auditing`), with golden fixtures updated. Runner: `pnpm --dir packages/cli install` once,
  then `pnpm cli:test`.
- backend: unit tests of the writer adapter and the purge service, e2e under
  `backend/test/acceptance/auditing/` for rollback-leaves-no-record, actor/tenant/impersonator capture,
  masked and excluded fields, read-only API and permission. Runner:
  `pnpm --filter aurora-back test src/@app/auditing/` (unit) and the e2e config for acceptance.
- Generated files carrying `@aurora-catalyst-generated` are not TDD'd; their logic is tested at the
  template.

### D15 — Global switch: `AUDITING_ENABLED`, read once at boot, applied at the writer binding

`AUDITING_ENABLED` (default `true`) is declared in the `env` block of `blueprint/packages/tools.yaml`
as `AUDITING_ENABLED: 'true'` (the manifest parser accepts only strings or `null`; a keyed value is
written to `backend/.env` on `catalyst add` when absent, the same channel as `MAILER_ENABLED` in
`blueprint/packages/identity.yaml`). It is read once, in the factory of the bridges provider of D6
(`provide: AuditingWriter`), through a pure function `parseAuditingEnabled(value)`: absent or `'true'`
→ enabled; `'false'` → disabled; anything else throws at boot naming the variable and the value
(fail fast). Enabled binds `AuditingDataChangeWriterAdapter`. Disabled binds
`AuditingDataChangeWriterDisabledAdapter` (same folder), whose `write` resolves without inserting,
and the factory logs one `warn` line: data-change auditing is disabled by `AUDITING_ENABLED=false`.

- *Why at the binding:* the decision is taken once, in one place, at boot; no repository, agent or
  write path consults anything per write. The YAML `auditing.isActive` declarations, the generated
  repositories and core-back are untouched, so the declaration stays the contract (golden rule 1).
- *Why it is not a safety net:* it is not a fallback chosen because wiring is missing (that case still
  fails DI, D6); it is an operator declaration, explicit and logged at every boot (golden rule 2).
- *Trade-off accepted:* with auditing disabled, audited repositories still open their transaction and
  pre-read (D1). Skipping that would add a second runtime condition to the core-back helper with no
  measured need (golden rule 3); the disabled mode is an exceptional operating state.
- The retention purge (D9) does not depend on the writer and keeps running.
- *Rejected — key-value key `auditing.isEnabled`:* an application administrator with key-value
  permission could switch auditing off, change data and switch it back on with no trace, which breaks
  the immutable-log purpose; it also costs a lookup or a cache per write. Turning auditing off must
  require server access.

### D16 — A bulk insert with a conflict target records only what it really wrote

Measured on the dev database: every boot recorded ~680 `BULK_CREATED` records for rows the seeders
had already written (`IamPermission`, `IamBoundedContext`, `ToolsKeyValue`, `ReportingReportCategory`),
because `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` returns every conflicting row even when the
update changes nothing, and the agent audits whatever the write returns.

- The `DO UPDATE` carries `WHERE (t.f1, ...) IS DISTINCT FROM (excluded.f1, ...)` over the resolved
  update fields (without `updatedAt`, which every write refreshes). An unchanged row is neither
  written nor returned. The single-row upsert gets the same guard.
- `RETURNING` also carries `(xmax = 0)` under an internal alias: true for an inserted row, false for an
  updated one. The repository splits the rows on it and strips the alias, so callers see the same row
  shape as before. Inserted rows are recorded as `BULK_CREATED`, updated rows as `UPSERTED`.
- *Why not read the existing rows first:* the guard costs no extra query and cannot disagree with the
  statement that actually ran.
- The `DO NOTHING` path is untouched: it returns only inserted rows.

## Risks / Trade-offs

- [Every audited write now opens a transaction and an extra insert] → measured cost is one round trip
  and one row; the bulk paths insert all records in one statement.
- [A read inside the wrapper on `this.db` starves the pool] → the helper passes `tx` to every read it
  performs; hand-written `*AggregateHook` overrides that read through `this.db` are listed by grep and
  switched to `getConnection(options)` in the same change.
- [Boot fails after merge for any boot-time writer not covered] → the failure is visible
  (`RequestContextNotOpenError` naming the call site); e2e boot runs before the PR.
- [A write path outside the repository is not audited] → documented non-goal; the skill states it.
- [The breaking YAML key hits consumer projects] → the loader message names the replacement; the
  installed-project upgrade path regenerates with the new CLI; release notes flag it.
- [Large audit table] → index for the history query, daily batched purge.

## Migration Plan

1. core-back port, agent and helper (unit-tested).
2. CLI loader, model, templates, golden tests; build the CLI.
3. Migrate the YAMLs; regenerate every bounded context; reconcile `.origin`.
4. Auditing bounded context: YAML, generation, migration (`pnpm db:generate --name add-auditing-data-change`),
   adapter, purge, seeder, frontend before/after view.
5. Boot-time contexts and hand-written `auditing` references.
6. Packager mirror, scaffold build check, schema repository.

Rollback: revert the merge; the new table can stay empty or be dropped by a follow-up migration. No
existing data is transformed.
