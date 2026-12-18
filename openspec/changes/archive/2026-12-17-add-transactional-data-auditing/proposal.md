# Proposal

## Why

`hasAuditing: true` promises an audit trail and writes nothing: `AuditingRunner` is bound to a no-op
(`backend/src/@aurora/shared.module.ts:34`), and even a real implementation would run synchronously,
after the write and outside its transaction, so a rollback could leave a record and a failure could
lose one silently. A client being migrated to Aurora Catalyst requires a queryable history of data
changes (who changed what, when, before and after) with configurable retention. This is piece P2 of
PRD doc-17; its prerequisite, the request context (P1, T-458), has shipped. Backlog task: T-459.

## What Changes

- **BREAKING** — the port `AuditingRunner` is renamed `AuditingWriter` in `packages/core-back`, the CLI
  templates and every regenerated repository. Its contract changes from a synchronous `void` call made
  after the write to an asynchronous write that runs inside the SAME transaction as the entity write.
  A rollback leaves no audit record. `AuditingRunnerDisabledImplementationService` is deleted.
- **BREAKING** — the trigger is the entity's YAML declaration only. Every write through the repository
  of an audited entity is recorded, whatever its origin (API, internal service, job, seeder). The
  actor, the impersonator, the tenants and the correlation id are read from `RequestContext`; a write
  of an audited entity outside an open context fails with `RequestContextNotOpenError`.
- **BREAKING** — the `@Auditing()` parameter decorator, `AuditingMeta`, `AuditingAccount` and
  `RepositoryOptions.auditing` are removed, together with the request capture they carried (body, ip,
  user agent, params, query, method, base URL). Generated resolvers and controllers stop emitting
  them; hand-written code that passes `repositoryOptions: { auditing }` is updated.
- **BREAKING** — YAML contract (approved through the Architectural Artifact Gate): the module and
  pivot key `hasAuditing: <boolean>` is replaced by an `auditing` block:
  ```yaml
  auditing:
    isActive: true
    excludedFields: [diagnosis]   # never appear in the record, not even as changed
    maskedFields: [cardNumber]    # appear as changed with the value "[masked]"
  ```
  Properties typed `secret`, `password` or `encrypted` are always masked. `catalyst generate` fails
  when a listed field is not a column property of the aggregate, and rejects the legacy `hasAuditing`
  key with a message naming the new shape. All 112 `blueprint/**/*.module.yaml` that carry the key
  (85 with `true` at module or pivot level) are migrated, and the packager mirror is regenerated. A
  new major JSON schema version (`aurora-3.0.json`) is published from the separate `schema` repository
  and proposed to SchemaStore.
- Masking is total (`"[masked]"`); `maskedFields` is a plain list of names, which can later accept
  objects without breaking it.
- One audit record per affected row, `auditableId` always set when the aggregate has an `id`, values
  recorded as a per-column delta (a changed column carries its whole before and after value).
- The `auditing` bounded context leaves blueprint-only status: the module `side-effect` is reworked
  and renamed `data-change` (no table was ever created), with an index on
  `(modelName, auditableId, createdAt)`, a read-only API (no create, update or delete on any layer),
  and read-only list and detail screens that show the before and after values.
- Retention: key-value `auditing.retentionDays`, seeded with `365` (`NUMBER`); a daily purge deletes
  expired records in batches, without loading rows into memory, under an advisory lock; a missing or
  invalid value deletes nothing.
- Boot-time writers of audited entities (seeders, registrars) open a system request context.
- Global switch: the environment variable `AUDITING_ENABLED` (default `true`, declared in the `tools`
  manifest `env` block) is read once at boot. `false` writes no audit record from any repository and
  logs one line at boot; any value other than `true`/`false` fails the boot. It does not change any
  `auditing.isActive` declaration, and the retention purge keeps running. There is no key-value
  switch: turning auditing off requires server access.
- No rollback feature (broken in the legacy, no incident asks for it). HTTP communication monitoring
  (P3) is out of scope.

## Capabilities

### New Capabilities

- `data-change-audit-log`: the `auditing/data-change` record (shape, immutability, index), its
  read-only API and permission, its read-only screens, and its retention purge.

### Modified Capabilities

- `drizzle-auditing`: the repository write paths record through `AuditingWriter` inside the write's
  transaction, read identity from the request context, emit one record per affected row with a
  per-column delta, and apply the declared exclusion and masking.
- `module-generation-cli`: the module and pivot schema accept the `auditing` block, validate its field
  lists and reject the legacy `hasAuditing` key.
- `backend-module-generator`: the generated repository injects `AuditingWriter` and carries its
  audit declaration only when `auditing.isActive: true`; generated transports no longer emit
  `@Auditing()`.
- `catalyst-nestjs-primitives`: the skill no longer inventories `@Auditing()` and its audit-logging
  anti-pattern points at the YAML declaration.
- `catalyst-backend-testing`: the write-handler template fakes `HandlerMeta` without
  `repositoryOptions.auditing`.
- `catalyst-handler-composer-skill`: the additional-APIs reference no longer documents an auditing
  branch in the emitted transports.
- `iam-account-create-orchestration`: the account resolvers forward `handlerMeta` without auditing
  metadata.

## Processes affected

None. The audit screens are consultation screens; no business process gains, loses or reorders a
step. The outcome is re-checked with `/processes:check` before the pull request (acceptance
criterion #9).

## Business rules affected

- `BR-TOOLS-ASSISTANT-CONVERSATION-001` — mantiene. The audit purge mirrors its retention semantics
  (configured days, definitive deletion, invalid value deletes nothing) without changing it.
- `BR-TOOLS-KEY-VALUE-001` — mantiene. `tools/key-value` declares `maskedFields: [value]`, because a
  `SECRET` row stores its ciphertext in the plain `value` column, which the audit log must not return.
- `BR-TOOLS-MAILBOX-001`, `BR-TOOLS-FILE-STORAGE-001`, `BR-TOOLS-CUSTOM-FIELD-007`,
  `BR-BPP-PARTNER-PAYMENT-METHOD-001`, `BR-OAUTH-APPLICATION-003`, `BR-IAM-USER-017` — mantiene.
  Their secrets are `encrypted`, `secret` or `password` properties, always masked in the audit log, so
  no read of the audit API returns them.
- `BR-OAUTH-CREDENTIAL-006` — mantiene. The impersonation audit row is a separate mechanism; data
  changes made during an impersonation additionally record `impersonatedBy`.

### Nuevas

- BR-AUDITING-DATA-CHANGE en `auditing/data-change` — Cada escritura de una entidad auditada deja su registro en la misma transacción, con actor, impersonador y tenants del contexto de petición; un rollback no deja registro
- BR-AUDITING-DATA-CHANGE en `auditing/data-change` — Los campos excluidos nunca aparecen en el registro; los enmascarados y los de tipo `secret`, `password` o `encrypted` aparecen como `[masked]`; no se guarda el cuerpo de la petición
- BR-AUDITING-DATA-CHANGE en `auditing/data-change` — El registro de auditoría es inmutable: la API solo lee, y solo la purga por retención borra
- BR-AUDITING-DATA-CHANGE en `auditing/data-change` — Los registros se borran de forma definitiva al superar la retención configurada (`auditing.retentionDays`); un valor ausente o inválido no borra nada
- BR-AUDITING-DATA-CHANGE en `auditing/data-change` — La auditoría solo se desactiva desde el servidor con `AUDITING_ENABLED=false`, leída al arrancar: ningún repositorio escribe registros, el arranque lo indica en el log y la purga por retención sigue ejecutándose; ningún administrador de la aplicación puede desactivarla

## Harness rules applicable

- `HR-PORTS-001` — COMPLY. `AuditingWriter` is an abstract port in `packages/core-back`; its adapter
  lives in application code and is bound by the composition, never imported by core-back.
- `HR-BRIDGES-004` — COMPLY. The adapter that persists records for every bounded context lives under
  `backend/src/@bridges/auditing/` and is registered through a bridges provider.
- `HR-CODEGEN-001` — COMPLY. Regenerated repositories, resolvers and controllers are reconciled
  through `.origin`; generated files are edited where needed, never shadowed.
- `HR-MODULES-001` — COMPLY. The auditing module is generated from its YAML and customised in place
  (writer adapter, purge service, before/after view); no parallel module is created.
- `HR-PERSISTENCE-001` — COMPLY. The audit delta is a report of changed columns, not an object
  handed to a write; it compares per column (deep equality, whole-column emission), and no update
  payload is computed differently.
- `HR-FLOWS-001` — COMPLY. No hand-written protocol flow is added; the purge is a scheduled service
  inside the generated module.
- `HR-BARRELS-005` — COMPLY. New code imports other modules through their barrels.
- `HR-BARRELS-002` — COMPLY. New barrels follow the barrel lint.
- `HR-ACL-001` — COMPLY. The adapter and the purge use the canonical types from `@api/graphql`, with
  no double cast.
- `HR-ARTIFACTS-001` — COMPLY. The packager mirror (`module-definitions` sidecar, scaffold) is
  regenerated by the packager and stays under its drift gate.

## Impact

- `packages/core-back` (supervised-only path): `domain/persistence/` (port rename and new contract,
  disabled implementation deleted), `domain/types/aurora.types.ts` (`AuditingMeta`,
  `AuditingAccount`, `RepositoryOptions.auditing` removed, event enum reduced),
  `domain/decorators/auditing.decorator.ts` (deleted), `infrastructure/persistence/drizzle/`
  (agent and both repository bases).
- `packages/cli`: schema loader, model, validation, sheets sync, repository / resolver / controller
  templates, golden fixtures and tests; scaffold `shared.module.ts`; packager mirror of the module
  definitions.
- `blueprint/`: 112 module YAMLs migrated; `blueprint/auditing/` reworked (`data-change` module,
  `CONTEXT.md`, locks).
- `blueprint/packages/tools.yaml`: the `auditing` bounded context ships inside the existing `tools`
  package (no new package), so every scaffolded project with `tools` gets the writer binding; its
  `env` block declares `AUDITING_ENABLED: 'true'`.
- `backend/`: every bounded context regenerated (repositories, resolvers, controllers),
  `backend/src/@app/auditing`, `backend/src/@api/auditing`, `backend/src/@bridges/auditing`, a
  Drizzle migration, `shared.module.ts`, boot-time writers, hand-written code passing
  `repositoryOptions.auditing`.
- `frontend/src/app/domains/admin/apps/auditing`: generated read-only list and detail, plus a
  before/after view.
- Separate repository `/Users/carlos/Projects/aurora/schema`: `aurora-3.0.json` and `catalog.json`,
  then a SchemaStore pull request.
- Skills: `catalyst-schema` (`types-reference.md`), `catalyst-nestjs-primitives`,
  `catalyst-handler-composer`, `catalyst-backend-testing`, `catalyst-cross-bounded-context-ports`,
  `catalyst-field-schema`; registry regenerated.
- Security surface: sensitive data at rest (masking), a new read endpoint over every audited entity,
  the global switch `AUDITING_ENABLED` (server-only), a raw batched `DELETE` — a `/security-review` gate runs before the final verification.
