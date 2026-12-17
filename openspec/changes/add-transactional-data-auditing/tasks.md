# Tasks

Backlog task: T-459. Acceptance criteria (AC) of T-459 are cited as `[AC#n]`.
`packages/core-back` is a SUPERVISED-ONLY path (`SUPERVISED_ONLY_PATHS`, `scripts/backlog/guards.ts`):
group 1 is shaped by a person in an interactive session and never dispatched.
TDD is active for every hand-written task: write the failing test first, see it fail, then implement.
Runners: core-back `pnpm --filter @aurorajs.dev/core-back test <file>`; CLI `pnpm --dir packages/cli install`
(once per worktree) then `pnpm cli:test`; backend `pnpm --filter aurora-back test src/@app/auditing/`.

## 1. core-back: `AuditingWriter` port, agent and transactional helper (supervised)

- [x] 1.1 Write failing unit tests for the agent's record building: one record per row for each event (`CREATED`, `BULK_CREATED`, `UPDATED`, `BULK_UPDATED`, `UPSERTED`, `DELETED`, `BULK_DELETED`), `auditableId` set (null for a row without `id`), per-column delta with whole jsonb/array values, empty `UPDATED` delta writes nothing; verify they fail against the current agent [AC#1]
- [x] 1.2 Write failing unit tests for exclusion and masking: `excludedFields` never appear (not even as changed keys), `createdAt`/`updatedAt`/`deletedAt` always excluded, masked fields appear only as `"[masked]"` and only when changed (update) or present (create/delete), an excluded masked-type field stays excluded; verify they fail [AC#4]
- [x] 1.3 Write failing unit tests for identity: actor kind/id, `impersonatedBy`, `tenantIds` (copied array, never null) and `correlationId` read from `RequestContext`; outside a context the write fails with `RequestContextNotOpenError` and the fake writer is never called; verify they fail [AC#3]
- [x] 1.4 Replace `AuditingRunner` with `AuditingWriter` (`write(records, { transaction }): Promise<void>`) and the `AuditingRecord` type in `domain/persistence/`; delete `auditing-runner-disabled-implementation.service.ts`; update the barrels; verify `pnpm --filter @aurorajs.dev/core-back build` passes for the persistence folder [AC#1]
- [x] 1.5 Remove `@Auditing()` (`domain/decorators/auditing.decorator.ts`), `AuditingMeta`, `AuditingAccount` and `RepositoryOptions.auditing`; reduce `AuditingSideEffectEvent` to the seven events of design D4; verify the core-back type check lists no remaining reference [AC#1, AC#4]
- [x] 1.6 Rewrite `DrizzleAuditingAgent` to build records (delta via per-column deep comparison, exclusion, masking, identity) and await the writer; verify tests 1.1–1.3 pass [AC#1, AC#3, AC#4]
- [x] 1.7 Write failing tests for the base-repository audit helper: reuses `repositoryOptions.transaction` without a savepoint; opens `db.transaction` when none is passed; runs the pre-read, the write, the `*AggregateHook` and the records on `tx`; a writer failure rejects the write and leaves no row; a repository without audit declaration opens no transaction; verify they fail [AC#2]
- [x] 1.8 Implement the helper in `DrizzleRepositoryBase` (`protected auditing?: RepositoryAuditing`), route every write method of `DrizzleCatalystRepository` and `DrizzleRepository` through it (create, insert, updateById, update, updateAndIncrement, upsert, deleteById, delete), drop the `options.auditing.auditingRunner` assignments and the `if (options?.auditing)` gates; verify tests 1.7 and the existing repository specs pass [AC#1, AC#2]
- [x] 1.9 Expose a helper the generated m2m link hooks call to record pivot links (`BULK_CREATED`/`BULK_DELETED`, pivot aggregate name) on the hook's transaction, with a failing test first; verify it passes [AC#2]
- [x] 1.10 Update `packages/core-back/src/domain/request-context/README.md` ("Not covered": audited writes now read the context, so boot-time writers must open one) and the core-back docs that mention `AuditingRunner`; verify `rg -n 'AuditingRunner|AuditingMeta|@Auditing' packages/core-back` returns nothing

## 2. CLI: schema loader, model and validation (TDD)

- [x] 2.1 Write failing loader tests: `auditing` block parsed on modules and pivots; absent block = not audited; `isActive: false` equals absent; legacy `hasAuditing` rejected naming file, module and the new shape; non-boolean `isActive` or non-list fields rejected; unknown name, `relationship` property, or name in both lists rejected; verify they fail [AC#4]
- [x] 2.2 Implement in `src/generator/domain/schema-loader.ts` and `model.ts` (`auditing?: { isActive; excludedFields; maskedFields }`, `buildPivotSchema` copies it, `hasAuditing` removed from the required list); verify 2.1 passes [AC#4]
- [x] 2.3 Add the pure function that computes the effective masked list (declared ∪ `isMaskedReadProperty` properties − excluded, YAML order) with failing tests first; verify they pass [AC#4]
- [x] 2.4 Update the sheets sync (`sheets/domain/types.ts`, `transformers/pivot-transformer.ts`, `sync/sheet-to-yaml.ts`, `sync/diff-engine.ts`) so the checkbox maps to `auditing.isActive` and a pull keeps `excludedFields`/`maskedFields`, with failing tests first; verify `pnpm cli:test` passes for `test/sheets/**`

## 3. CLI: templates and golden tests (TDD at `.eta` level)

- [x] 3.1 Write failing template tests: audited repository injects `AuditingWriter` and declares `{ writer, excludedFields, maskedFields }`; non-audited repository has no `AuditingWriter`/`AuditingRunner`; same for the `-i18n` and `-custom-field-value` repository templates; verify they fail [AC#1]
- [x] 3.2 Write failing template tests: a parent of an audited pivot records its link inserts and deletes; a parent of a non-audited pivot does not; the generated parent sets `hasAuditedPivots = true` when any of its pivots is audited, audited or not itself; verify they fail [AC#2]
- [x] 3.3 Write failing template tests: CRUD and additional-API resolvers and controllers emit no `@Auditing()`, no `AuditingMeta` and forward `{ timezone }` only; verify they fail [AC#4]
- [x] 3.4 Update the repository templates (`codegen/backend/@app/__module_name__/infrastructure/drizzle/*.repository.ts.eta`) and the resolver/controller templates (update, create, delete, additional-API); verify 3.1–3.3 pass [AC#1, AC#2, AC#4]
- [x] 3.5 Regenerate the `.golden` fixtures and update every test that references `AuditingRunner` or `hasAuditing` under `packages/cli/test`; verify `pnpm cli:test` passes in full (lint included) [AC#1]
- [x] 3.6 Update the scaffold template `packages/cli/src/templates/backend/application/src/@aurora/shared.module.ts` (no `AuditingRunner` binding or export) through the packager, never by hand; verify `node scripts/packager/publish.mjs --dry-run` lists it and `pnpm test:packager` passes
- [x] 3.7 Update `docs/AURORA-CATALYST-BRIEF.md` (source of the `packages/cli/src/templates/monorepo/docs/` mirror) and the CLI docs that name `hasAuditing`; verify `rg -n 'hasAuditing' packages/cli/src --glob '!templates/backend/module-definitions/**'` lists only the schema-loader rejection of the legacy key and the sheets column header `hasAuditing` (spreadsheet metadata, mapped to `auditing.isActive`)

## 4. JSON schema (separate repository `/Users/carlos/Projects/aurora/schema`)

- [ ] 4.1 In the `schema` repository (not this one), add `aurora-3.0.json`: module and pivot `auditing` block (`isActive` required boolean, `excludedFields`/`maskedFields` arrays of strings), no `hasAuditing`; keep `aurora-2.0.json` unchanged; verify a migrated YAML validates and a legacy one fails with the repository's own validator and `negative_test`
- [ ] 4.2 In the `schema` repository, update `catalog.json` (`url` → 3.0, `versions` gains `3.0`), commit on its own branch and open the SchemaStore pull request from there; record the PR link in the T-459 notes
- [ ] 4.3 Update `.claude/skills/catalyst-cli/references/schema-versioning.md` and `.claude/skills/catalyst-cli/SKILL.md` (current version `aurora-3.0.json`); verify the documented fetch command returns the new URL once SchemaStore merges, otherwise state "pending SchemaStore" in the T-459 notes

## 5. YAML migration and regeneration of every bounded context

- [x] 5.1 Migrate every `blueprint/**/*.module.yaml` carrying `hasAuditing` (112 files; module and pivot level): `true` → `auditing:\n  isActive: true`, `false` → key removed; add `maskedFields: [value]` to `tools/key-value` (keeps `BR-TOOLS-KEY-VALUE-001`) and `maskedFields: [secret]` to `tools/webhook`; verify `rg -n 'hasAuditing' blueprint` returns nothing and a `catalyst generate` load of each BC succeeds [AC#4]
- [x] 5.2 Document the `auditing` block in `.claude/skills/catalyst-schema/types-reference.md` (shape, masked types, validation errors, the per-entity golden-rule note) and the module-flags paragraph of `.claude/skills/catalyst-schema/SKILL.md`; verify the examples load with `catalyst generate`
- [x] 5.3 `pnpm cli:build`, then `catalyst generate back module --name=<bc>/<module> --force` for every module of every bounded context; reconcile each `.origin` one file at a time per `.claude/skills/catalyst-cli/SKILL.md` (writer, audit configuration and `@Auditing` hunks are relevant; any other hunk is drift); revert unrelated changes to `<bc>.seed.ts`, `<bc>.navigation.ts`, `<bc>-icons.providers.ts`; verify `catalyst origin list` is empty and `rg -n 'AuditingRunner|@Auditing\(' backend/src` returns nothing [AC#1]
- [x] 5.4 Remove every hand-written reference to `repositoryOptions.auditing` / `auditing: null` in `backend/src` and `backend/test` (adapters, seeders, specs, `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts`), and switch hand-written `*AggregateHook` overrides that read through `this.db` to `getConnection(options)`; verify `pnpm --filter aurora-back exec tsc --noEmit` passes [AC#1]
- [x] 5.5 Open a system request context (`RequestContext.run` with a declared system actor `<bc>.seeder`) in every boot-time writer of an audited entity (hand-written seeders and registrar adapters), with a failing test first for one representative seeder; verify the e2e app boots with no `RequestContextNotOpenError` [AC#3]
- [x] 5.6 Update the skills that document `@Auditing`/`AuditingRunner`/`repositoryOptions.auditing`: `backend/.claude/skills/catalyst-nestjs-primitives/` (inventory, anti-pattern #2, templates), `catalyst-handler-composer/` (SKILL.md, `additional-apis-workflow.md`, `create-handler.md`, `update-handler.md`), `catalyst-backend-testing/SKILL.md`, `catalyst-cross-bounded-context-ports/SKILL.md`, `catalyst-field-schema/SKILL.md`; regenerate their packager mirrors; invoke `.claude/skills/catalyst-update-skill-registry/SKILL.md`; verify `rg -n '@Auditing|AuditingRunner|repositoryOptions.auditing' backend/.claude .claude` returns nothing

## 6. Auditing bounded context: blueprint, backend and read-only API

- [x] 6.1 Replace `blueprint/auditing/side-effect.module.yaml` with `data-change.module.yaml` per design D5 (columns, enums, `tenantIds` NOT NULL default empty array, no `readOnly` properties (see D5), no `auditing` block, `hasTenant: false`, write operations excluded, composite index `(modelName, auditableId, createdAt)` via `indexFields` with an explicit `indexName` ≤ 63 chars); delete `side-effect-lock.json`; verify the YAML loads [AC#5, AC#6]
- [x] 6.2 Rewrite `blueprint/auditing/CONTEXT.md` to the present state (data-change: immutable, no rollback; http-communication: not built, P3); verify it names no rollback or request-capture behavior for data-change
- [x] 6.3 Generate `catalyst generate back module --name=auditing/data-change --tests`; register the bounded context; run `pnpm db:generate --name add-auditing-data-change` and check the `migration.sql` holds the composite index; verify `pnpm db:check` passes [AC#6]
- [x] 6.4 Write failing e2e tests under `backend/test/acceptance/auditing/`: no create/update/upsert/delete mutation or REST route exists; reads without `auditing.dataChange.get` get 403; a reader with the permission sees system records; verify they fail before generation and pass after [AC#5]
- [x] 6.5 Write the failing unit test of `AuditingDataChangeWriterAdapter` (inserts the given records on the given transaction, one statement for many records), then implement it in `backend/src/@bridges/auditing/data-change/adapters/` with its bridges provider (`provide: AuditingWriter`); remove the `AuditingRunner` binding from `backend/src/@aurora/shared.module.ts`; verify the unit test passes and the app boots (HR-BRIDGES-004, HR-PORTS-001) [AC#1]
- [x] 6.6 Write failing unit tests for `parseAuditingEnabled` (absent and `'true'` → enabled, `'false'` → disabled, `'yes'`/`''`/`'TRUE'` throw naming `AUDITING_ENABLED` and the value) and for the bridges provider factory (enabled binds `AuditingDataChangeWriterAdapter`; disabled binds `AuditingDataChangeWriterDisabledAdapter`, whose `write` inserts nothing, and logs exactly one warn line); verify they fail (design D15)
- [x] 6.7 Implement `parseAuditingEnabled`, `AuditingDataChangeWriterDisabledAdapter` and the factory in the bridges provider of 6.5, reading `AUDITING_ENABLED` once; document the variable in `blueprint/auditing/CONTEXT.md` (default, effect, purge unaffected, no key-value switch); verify 6.6 passes and the app boots with the variable absent, `true` and `false`

## 7. Distribution inside the `tools` package (design D7)

- [x] 7.1 Add the `auditing` bounded context (backend `@app`/`@api`/`@bridges` paths, aggregate, bridges provider, frontend app) to the `tools` package manifest `blueprint/packages/tools.yaml` (no new package) and keep `PACKAGES` in `packages/cli/src/generator/domain/config.ts`; verify `package-manifest-catalog.test.ts` passes
- [x] 7.4 Declare `AUDITING_ENABLED: 'true'` (quoted: the manifest parser accepts only strings or `null`) in the `env` block of `blueprint/packages/tools.yaml`, mirrored by the packager; check the hand-maintained scaffold `packages/cli/src/templates/backend/env/.env` and add `AUDITING_ENABLED=true` there only if it lists the other package `env` keys (it is the `MAILER_ENABLED` precedent that decides; do not add a second channel otherwise); verify a `catalyst add tools` in the scaffold build check writes the key to `backend/.env`
- [x] 7.2 Regenerate the packager mirror (`node scripts/packager/publish.mjs`), including the `module-definitions` sidecar of every migrated YAML; verify `pnpm test:packager` passes and the template drift check is clean
- [x] 7.3 Run the scaffold build check locally (`catalyst new`, `catalyst add identity` … per `.github/workflows/scaffold-build-check.yml`); verify every step compiles and loads the module graph

## 8. Retention and purge

- [x] 8.1 Declare `auditing.retentionDays` (`NUMBER`, value `'365'`, fixed UUID, description) in `backend/src/@app/auditing/auditing.seed.ts` and seed it from `backend/src/@api/auditing/auditing.seeder.ts` through `TOOLS_KEY_VALUE_SEEDER` with `conflictUpdateFields` omitting `value`, inside a system request context; failing test first that a reboot keeps an operator value; verify it passes [AC#7]
- [x] 8.2 Write failing unit tests for the purge service: missing/inactive/non-numeric/non-integer/`< 1` value deletes nothing and logs a warning naming the key; lock not acquired stops; repeated batches until a batch deletes fewer rows than the batch size; no statement uses `RETURNING`; verify they fail [AC#7]
- [x] 8.3 Implement `auditing-data-change-retention.service.ts` per design D9 (`@Cron` daily, `@WithSystemContext`, key read through `TOOLS_KEY_VALUE_CONFIG` before any transaction, one transaction per batch with `pg_try_advisory_xact_lock`, bound parameters through the Drizzle `sql` template); add the `@rule` JSDoc citation once the rule is promoted (cite `BR-TOOLS-ASSISTANT-CONVERSATION-001` semantics in the comment meanwhile); verify 8.2 passes [AC#7]
- [x] 8.4 Write an e2e test under `backend/test/acceptance/auditing/` that seeds records older and newer than the retention, runs the purge and checks only the old ones are gone; verify it passes [AC#7]
- [x] 8.5 Write failing e2e tests on an app booted with `AUDITING_ENABLED=false` (set before the testing module compiles): create, update and delete of an audited entity succeed and leave no data-change record; the purge still deletes expired records; verify they pass after 6.7 (design D15)

## 9. Frontend: read-only list and detail with before/after values

- [x] 9.1 Generate `catalyst generate front module --name=auditing/data-change`; verify the list and detail render with no new, edit or delete action and that `blueprint/auditing/actions.yaml` gained only open actions [AC#8]
- [x] 9.2 Write the failing spec of a presentational before/after component (`auditing-data-change-values`: one row per column of `oldValue ∪ newValue`, before and after, `[masked]` shown as is), then implement it with Spartan and wire it into the generated detail; verify `ng test --include` of the component passes [AC#8]
- [x] 9.3 Add the i18n keys (es, en) and the navigation entry with its icon; verify the screen in the worktree app (`pnpm dev`) for an `UPDATED` record of `iam/role` [AC#8]

## 10. End-to-end guarantees

- [x] 10.1 Write failing e2e tests under `backend/test/acceptance/auditing/`: a handler transaction that updates an audited entity and throws leaves neither change nor record; a write without caller transaction whose record insert fails leaves no change [AC#2]
- [x] 10.2 Write failing e2e tests: a GraphQL update by an authenticated account records actor, tenants and correlation id (the `x-correlation-id` sent); an impersonated session records `impersonatedBy`; a cron under a system context records actor kind `SYSTEM` and `tenantIds: []` [AC#3]
- [x] 10.3 Write failing e2e tests: an `iam/user` password change records `password: "[masked]"`; a `tools/key-value` `SECRET` update records `value: "[masked]"`; a module with `excludedFields` never shows them; no record column holds request body, ip or user agent [AC#4]
- [x] 10.4 Make 10.1–10.3 pass and run the full backend suites (`pnpm --filter aurora-back test` and the e2e config with `--maxWorkers=4`); verify both are green — e2e: 17 failures in 5 files (purchase-invoice-review, assistant-ask, user-sensitive-fields-masking, core-back-exception-status, storage-account-file-manager-graphql) are pre-existing: the same 17 tests fail on origin/main (measured 2026-12-16), none introduced by this change

- [x] 10.5 Write failing tests, then make a bulk insert with a conflict target record only what it wrote (D16): `WHERE ... IS DISTINCT FROM` guard on the `DO UPDATE`, `(xmax = 0)` split into `BULK_CREATED` (inserted) and `UPSERTED` (updated), no record for unchanged rows, flag never returned to callers; verify the core-back repository specs and the backend auditing e2e pass

- [x] 10.6 Write failing tests, then make the `refresh_token`, `authorization_code` and `client_credentials` grants set the account their validated credential names as the request-context actor before the `dPermissions` refresh (public endpoint, no guard); verify the grant specs and `test/acceptance/auditing/data-change-token-grant-identity.e2e-spec.ts` pass

- [x] 10.7 Write failing tests, then make the `dPermissions` snapshot deterministic (`iamCreatePermissionsFromRoles` sorts `all` and every role array) so the token-issuance refresh writes nothing for a pure reorder and one sorted write for a real change (BR-IAM-ACCOUNT-007); verify the iam bridge unit specs pass. A snapshot stored unsorted is rewritten once on its next refresh

## 11. Closing reviews

- [x] 11.1 SPEC CONFORMITY — in FRESH context, a read-only verifier (not the implementer) walks every requirement and scenario of the change's delta specs and classifies each as implemented, partial or missing with evidence (file:line and covering test); checked boxes are not evidence; any partial or missing item returns to implementation before 11.2
- [x] 11.2 SECURITY REVIEW — run `/security-review` over the change's diff in FRESH context (not the implementer): masking of secrets at rest, the new read endpoint and its permission, the raw batched `DELETE`, the writer binding; fix confirmed findings before 11.3
- [x] 11.3 FINAL VERIFICATION — `judgment-day` with two blind judges in FRESH context, orchestrator verifies every severe finding, fix, one scoped re-judge; add `/code-review high` because the diff touches `packages/`; verify no open severe finding [AC#1–#8]
- [x] 11.4 Processes and business rules of `auditing` reviewed: `/processes:check` and `/business-rules:check` on the branch; record `sin cambios | actualizados <ids>` in T-459 [AC#9]
- [x] 11.5 User manual of `auditing` reviewed with `.claude/skills/catalyst-user-manual/SKILL.md` (task, diff and chapter for the data-change screens); record `sin cambios | actualizado <capítulos>` in T-459 [AC#11]
- [x] 11.6 Technical documentation review with `catalyst-docs-from-spec` (task and diff): list the docs pages the change makes stale (core-back persistence, CLI YAML reference, request context); the docs pull request itself is produced after archive (see Workflow follow-up), so record `pendiente tras archivo` with that list in T-459 [AC#10]
- [ ] 11.7 Tick every acceptance criterion of T-459 with its evidence and open the pull request to `main`

## Workflow follow-up

- After `/openspec-archive-change`, run `/business-rules:promote` for the rules declared under `Nuevas` in the proposal and record the promoted ids (or `sin cambios`) in T-459.
- After archive, document the change with the `catalyst-docs-from-spec` skill of the docs project (the change touches `packages/core-back`, `packages/cli`, `.claude/`) and record the docs PR number (or `sin cambios`) in T-459 [AC#10].
- Merge the SchemaStore pull request opened in 4.2 and confirm the catalog serves `aurora-3.0.json`.
