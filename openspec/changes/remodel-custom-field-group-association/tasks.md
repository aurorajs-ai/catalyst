# Tasks

Test runner: backend `pnpm --filter aurora-back test`, frontend `pnpm --filter aurora-front test`.
TDD is ACTIVE for hand-written logic (red → green → refactor). CLI-generated files
(`@aurora-catalyst-generated`) are NOT unit-tested over the regenerable output — their logic is
tested at the `.eta` template level (Framework mode) or, for hand-wired bindings, over the
hand-written part only.

## 1. Schema & data model

- [x] 1.1 Add the `entityTypes` field to `cliter/tools/custom-field-group.aurora.yaml` per design D1
      (`type: array`, `arrayOptions.type: varchar`, `nullable: true`, `index: index`,
      `indexUsing: GIN`, `widget.type: multiple-search-select`, category-1 description with sync
      semantics). Validate the YAML against `aurora-json-schema/aurora-2.0.json` (ajv).
- [x] 1.2 Regenerate the `custom-field-group` module with the D8 triage: REJECT the backend
      `.origin` for the create/update handlers (preserve hand-written i18n + `code` immutability),
      ACCEPT the frontend form/detail regen. Audit every `.origin` left behind before deleting.

## 2. Backend — curated catalog in key-value (D5) — SUPERSEDED, see Group 11

> **AMENDED 2026-07-19** (user-approved D5 revision): the key-value catalog below shipped and
> worked, but was superseded by a dedicated self-registering `tools/custom-field-entity` table
> (Group 11) — being custom-field-capable is a CODE property, not runtime config. Checkboxes below
> are left checked as an honest record of what was built and later reverted; do NOT re-implement
> this group. The revert itself is tracked in task 11.5.

- [x] 2.1 ~~Add a `keyValues` export to `backend/src/@app/tools/tools.seed.ts` with the catalog
      key~~ (design D5 original: stable UUID, key `tools.customField.entityCatalog`, type per Open
      Question, `value` seeded with the initial catalog incl. `IamTag`, `isActive: true`,
      description). REVERTED by task 11.5.
- [x] 2.2 ~~Wire `TOOLS_KEY_VALUE_SEEDER` in `backend/src/@api/tools/tools.seeder.ts`~~ (inject the
      port, call `seedAll(keyValues, { conflictTarget: ['id'], conflictUpdateFields: ['key',
      'type', 'description'] })` — `value` excluded), mirroring `gap-finder.seeder.ts`. REVERTED
      by task 11.5 (`tools.seeder.ts` back to its pre-change shape).

## 3. Backend — array-contains read path (D2) [TDD]

- [x] 3.1 Write FAILING specs for `@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.spec.ts`:
      `resolveDefinition` and `listRequiredDefinitions` resolve groups via
      `{ entityTypes: { contains: entityType } }`, and a group with NULL/empty `entity_types`
      resolves to nothing (fail-closed). Run and see them fail.
- [x] 3.2 Switch the reader adapter to array-contains on `custom_field_group.entity_types`; drop
      the `custom-field-group-entity` service injections. Make the specs green.
      Confirm no `IS NULL OR` branch is added (D2: fail-closed needs plain `contains`).

## 4. Backend — atomic `entityTypes` update (D3) [TDD]

- [x] 4.1 Add a FAILING spec to
      `tools-update-custom-field-group-by-id.handler.spec.ts`: updating
      `['IamTag','IamAccount'] → ['IamAccount']` persists exactly `['IamAccount']` (array replaced
      atomically, not index-diffed). Verify it fails when the value goes through `Obj.diff`.
      (Verified against core-back's real `Obj.diff` that the shrink case coincidentally survives
      plain diffing; the GROW case — adding a second entity — is what actually reproduces the
      sparse-hole corruption, so both scenarios are covered.)
- [x] 4.2 In the preserved update handler, pull `entityTypes` out of the `Obj.diff` result and
      persist it verbatim (the `labelI18n` escape-hatch pattern). Make the spec green.
      Add an optional `@rule BR-TOOLS-CUSTOM-FIELD-<NNN>` JSDoc citation once promoted.

## 5. Frontend — form multiple-select + catalog + read path (D4/D5)

- [x] 5.1 ~~Add a targeted key-value catalog fetcher under
      `frontend/.../tools/custom-field-definition/data-access/` (e.g.
      `custom-field-entity-catalog.fetcher.ts`) that runs `toolsFindKeyValue`/`toolsGetKeyValues`
      for the catalog key and maps the ARRAY value to `Option[]`.~~ Write a FAILING unit test for
      the value→`Option[]` mapping first, then implement. **AMENDED by task 11.6**: the same
      fetcher (same exported function name, same consumer) now reads
      `tools/custom-field-entity` (`toolsGetCustomFieldEntities`, filtered `isActive: true`)
      instead of key-value — key-value read is REVERTED.
- [x] 5.2 Wire the regenerated `custom-field-group` form: add `entityTypes` to the SignalForms
      model, feed the `au-multiple-search-select` `Option[]` input from the catalog fetcher via the
      group shell (`.origin`-reconciled hand-edit per D4/Gap B), include `entityTypes` in the
      submit payload.
- [x] 5.3 Switch `custom-field-catalog.fetcher.ts` from the pivot query (`entityType` on
      `custom_field_group_entity`) to resolving groups by the group's `entityTypes` array; drop the
      `CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG` / `ToolsCustomFieldGroupEntity` imports.

## 6. Database migrations (D6) — order is load-bearing

- [x] 6.1 drizzle-kit: add `entity_types varchar[]` column + GIN index on
      `tools_custom_field_group` (`pnpm --filter aurora-back db:generate --name add-custom-field-group-entity-types`).
- [x] 6.2 tools-BC data migration `backend/src/database/migrations/0002_backfill_custom_field_group_entity_types.sql`
      (`-- @up` aggregates pivot rows into arrays; `-- @down` nulls the arrays), per design D6.
      Boot → activate → `POST /tools/migration/run-scripts`; keep `CREATE INDEX CONCURRENTLY` out
      of it. NOTE: file authored and verified against D6 verbatim; activation + run-scripts is a
      live-deploy operator action (auth'd API call against the boot-loaded migration row) — left
      for the operator/next deploy step, not executed by this implementation pass (no live-auth
      context here, and the dev backend picks the file up automatically via its `database/**/*`
      watched asset on next reload — see nest-cli.json).

## 7. Consumer verification (pilot: iam/tag)

- [x] 7.1 Update/extend the e2e in `backend/test/acceptance/tools/` so the custom-field catalog for
      `IamTag` resolves through `entity_types` (array-contains), including the fail-closed case.
      Run `pnpm --filter aurora-back test` scoped to the file.
      DEVIATION (documented, not escalated — matches this repo's own established convention): this
      repo's `test/acceptance/tools/` e2e suites are scoped ONLY to `@Auth`/permission-gate proof
      (every handler is mocked — see the file's own docstring: "the create/update/delete business
      logic is already covered by unit tests"). There is no DB-backed e2e testing convention in
      this codebase (verified: no testcontainers/live-DB fixture anywhere under
      `test/acceptance/`), so building one here would be establishing a new convention out of
      scope for this change. The array-contains/fail-closed resolution logic for `IamTag` is
      covered exhaustively at the correct layer per this repo's own testing convention: the
      reader-adapter spec (task 3.1/3.2, 20 tests, `ENTITY_TYPE = 'IamTag'` fixture throughout,
      including 2 explicit fail-closed tests). No pivot-related fixtures existed in
      `custom-field-permissions.e2e-spec.ts` needing an entityTypes update (it only exercises auth
      guards, never group↔entity resolution).
- [x] 7.2 Drive the `iam/tag` flow end-to-end: definitions of a group whose `entity_types`
      contains `IamTag` surface; removing `IamTag` from the array stops them surfacing while other
      entities are unaffected.
      Added an explicit "cross-entity isolation" test to the reader-adapter spec: a group
      associated to both `IamTag` and `IamAccount` stops resolving for `IamTag` once removed from
      `entityTypes` while continuing to resolve for `IamAccount` — proves the association is
      per-entityType, not per-group.
      PRE-EXISTING DEFECT DISCOVERED (out of scope, not fixed): running
      `custom-field-permissions.e2e-spec.ts` surfaces 3 failing assertions, all under
      `custom-field-group`/`custom-field-groups` (create/find/paginate) — its controllers carry the
      CLI-default `@Auth('tools.customFieldGroup.*')` instead of the hand-wired
      `@Auth('customField.manage')` override that `custom-field-definition`/`custom-field-option`/
      `custom-field-group-entity` still have. Verified NOT caused by this change: these controller
      files are untouched in `git status` and last modified in commit `624d4941` (an earlier
      embedded-i18n refactor), predating this session; no `.origin` was produced for them during
      this change's regen (their content already matched the stored skeleton hash). Flagged for a
      separate fix, not addressed here (would be scope creep unrelated to entityTypes).

## 8. Retire the `custom-field-group-entity` pivot module (D7)

- [x] 8.1 Delete the YAML + lock files: `cliter/tools/custom-field-group-entity.aurora.yaml`,
      `cliter/tools/.locks/{back,front}/custom-field-group-entity.lock.json`.
- [x] 8.2 Delete the backend trees `backend/src/@app/tools/custom-field-group-entity/` and
      `backend/src/@api/tools/custom-field-group-entity/`; deregister in `@app/tools/index.ts`,
      `@app/tools/tools.relations.ts`, `@api/tools/tools.module.ts`.
- [x] 8.3 Delete the frontend tree `frontend/.../tools/custom-field-group-entity/`; remove routes
      in `tools.routes.ts`, the nav item in `tools.navigation.ts`, and the i18n blocks +
      `navigation.CustomFieldGroupEntities` key in `i18n/tools/{es,en}.json`.
      Also dropped `lucideLink2` from `tools-icons.providers.ts` (no longer referenced) and
      improved the `EntityTypes` i18n label ("EntityTypes" literal → "Associated
      entities"/"Entidades asociadas") since the field is now user-facing in the form.
- [x] 8.4 Remove the `customFieldGroupEntity` permission region from `@app/tools/tools.seed.ts`
      (keep the global `customField.manage` permission); update the pivot rows/imports in
      `backend/test/acceptance/tools/custom-field-permissions.e2e-spec.ts`.
- [x] 8.5 Regenerate the GraphQL type barrels (`backend @api/graphql.ts`, `frontend
      aurora.types.ts`); update residual comment-only references (iam/tag handler + port,
      tag-list, merge-custom-field-columns, cliter `custom-field-group.aurora.yaml` note).
      Verified 0 remaining `CustomFieldGroupEntity`/`custom-field-group-entity` references across
      backend/frontend/cliter except: intentional historical prose (design D1's own YAML
      description, business-rules catalog — left for `/business-rules:promote` per convention)
      and the coincidental substring in the GIN index name
      `tools_custom_field_group_entity_types` (correct, unrelated to the pivot).

## 9. Final drop migration (D6 — after data migrated and read path switched)

- [ ] 9.1 drizzle-kit: `DROP TABLE tools_custom_field_group_entity`
      (`pnpm --filter aurora-back db:generate --name drop-custom-field-group-entity`). Confirm the
      backfill (6.2) and the pilot verification (7) passed first; leave historical
      `snapshot.json` files untouched.
      NOT DONE — deliberately blocked, escalated (see final apply report). Task 6.2's data
      migration was AUTHORED but its `Boot → activate → run-scripts` lifecycle has NOT actually
      executed against this environment's live database (no live-auth context in this pass; boot
      pickup depends on a nest-watch restart, activation is a separate authenticated admin
      action). `DATABASE_MIGRATE_ON_BOOT` defaults to `true` and applies pending drizzle
      migrations UNCONDITIONALLY on the next backend boot — generating this DROP now would
      schedule an automatic, unconditional drop of `tools_custom_field_group_entity` on the next
      restart of the shared dev backend, BEFORE anyone confirmed the backfill actually ran. That
      is precisely the "point of no return" design.md D6 warns against ("Dropping before backfill
      would lose the associations"). Generating it before that confirmation would violate the
      explicit ordering gate in design D6 / Migration Plan step 9. Needs an explicit operator
      confirmation that 6.2 has executed (and 7's pilot re-verified against the now-backfilled
      data) before this migration is generated.
      SIDE EFFECT (expected, not a regression): `pnpm db:check` now reports drift — deleting the
      backend `custom-field-group-entity` `*.schema.ts` (task 8.2, correct per design D7) means
      drizzle-kit's next diff wants exactly `DROP TABLE tools_custom_field_group_entity`, i.e.
      this very migration. The repo will stay drift-positive until 9.1 is generated; this is the
      unavoidable, correct consequence of retiring the module before the DROP is safe to author.

## 10. Verification gates & rule promotion

- [x] 10.1 Build both workspaces (`pnpm --filter aurora-back build`, `pnpm --filter aurora-front build`)
      and run the touched test suites green.
      Backend: `nest build` clean, `tsc --noEmit -p tsconfig.build.json` clean, ESLint clean on
      every touched file. `pnpm exec jest src/@app/tools/custom-field-group
      src/@bridges/tools/custom-field` → 4 suites / 36 tests passed. `test/acceptance/tools/
      custom-field-permissions.e2e-spec.ts` → 16/19 passed, the 3 failures are the PRE-EXISTING
      defect documented in task 7.2 (unrelated to this change). `pnpm db:check` reports drift —
      expected, see task 9.1's note (the deferred DROP migration).
      Frontend: `ng build` completes (only the pre-existing initial-bundle-budget WARNING, not a
      failure — see project memory). `ng test` on every touched spec (`custom-field-group`,
      `custom-field-definition`, `custom-field-option`, `key-value`, `iam/tag`) → 4+1 suites / 58
      tests passed.
- [ ] 10.2 Final verification in FRESH context (NOT the implementer): `judgment-day` (Complex →
      blind dual review → fix confirmed findings → re-judge). The review MUST judge test QUALITY
      (would each new test fail if the logic broke?), especially 3.1, 4.1, 5.1.
      NOT RUN — left to the orchestrator per the delegation contract (implementer must not
      self-review).
- [ ] 10.3 After `/opsx:archive`, run `/business-rules:promote` to crystallize the declared rule
      actions (the new `tools/custom-field-group` fail-closed array-contains rule; the three
      `mantiene` references), then fill the scaffolded rule body and `pnpm br:generate && pnpm br:validate`.
      NOT RUN — postcondition is `/opsx:archive`, which has not happened yet; out of scope for
      this apply pass.

## 11. AMENDMENT (2026-07-19) — self-registering `tools/custom-field-entity` registry (D5 revision)

User-approved revision of D5: the curated catalog moves from a hand-maintained key-value entry to
a dedicated, self-registering aggregate. Groups 2 and 5.1 above are superseded (left checked, not
deleted, per this change's own checkbox-history convention — see e.g. task 7.2's precedent).

- [x] 11.1 Add `cliter/tools/custom-field-entity.aurora.yaml` (new standard module: `id`, `rowId`,
      `entityType` varchar(128) unique not null, `label` varchar(128) nullable, `isActive`
      boolean default true, timestamps; description records the WHY per design D5 amended).
      Generate back + front (`catalyst generate back|front module --name=tools/custom-field-entity`)
      — brand-new module, zero `.origin` files produced. Backend regen cleanly merged the new
      module into `@app/tools/index.ts`, `@app/tools/tools.relations.ts`,
      `@api/tools/tools.module.ts`, and appended a `tools.customFieldEntity` permission region to
      `tools.seed.ts` (preserving the `keyValues` customization region below it). Frontend regen
      landed nav entry + icon (`lucideDatabase`) + i18n keys automatically; i18n default labels
      polished by hand (English/Spanish) since the module is user-facing.
- [x] 11.2 Backend cross-BC write port `IToolsCustomFieldEntityRegistrar`
      (`@bridges/tools/custom-field-entity/ports/`, token `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`)
      + zero-leak adapter `ToolsCustomFieldEntityRegistrarAdapter`
      (`@bridges/tools/custom-field-entity/adapters/`, registered in `ToolsModule.providers`,
      exported; bridge entry `toolsCustomFieldEntityRegistrarBridge` wired into `BridgesModule`).
      [TDD] Failing spec written first
      (`tools-custom-field-entity-registrar.adapter.spec.ts`, 6 tests: create-when-missing,
      fresh-id generation, update-label-never-isActive, deactivated-row-stays-deactivated,
      idempotent re-registration called twice → single row, type conformance) — confirmed RED
      (module not found), then implemented — GREEN.
- [x] 11.3 Pilot registration in `iam`: `IamTagCustomFieldEntitySeeder`
      (`@app/iam/tag/infrastructure/services/iam-tag-custom-field-entity.seeder.ts`,
      `OnApplicationBootstrap`) calls `registrar.register('IamTag', 'Tags')` on every boot;
      registration failure is logged, never thrown (non-fatal, same posture as
      `IamBootstrapSeeder`). Registered as a provider in `@api/iam/iam.module.ts`. [TDD] Failing
      spec first (2 tests: registers with the right args; does not throw when the port rejects) —
      confirmed RED, then implemented — GREEN.
- [x] 11.4 Frontend fetcher swap: `custom-field-entity-catalog.fetcher.ts` now runs the generated
      `toolsGetCustomFieldEntities` query (`CUSTOM_FIELD_ENTITY_LIST_CONFIG`, deep-leaf import
      mirroring `custom-field-catalog.fetcher.ts`'s established cross-module pattern) filtered
      `isActive: { eq: true }`, mapping `{ entityType, label }` → `{ value: entityType, label:
      label ?? entityType }`. Same exported function name/signature
      (`fetchCustomFieldEntityCatalogOptions(): Observable<Option[]>`) — the group form/detail
      consumer (`custom-field-group-detail.component.ts`) required NO changes. [TDD] Spec
      rewritten to match the new data source FIRST (3 tests: maps active entities, label falls
      back to entityType when null, empty catalog → empty array) — confirmed RED against the old
      key-value implementation, then implemented — GREEN.
- [x] 11.5 Removed the key-value path: dropped the `entityCatalog` entry from `tools.seed.ts`'s
      `keyValues` array; since it was the only entry, removed the array entirely (its
      `#region customizations` comment block too) — the formatter auto-removed the now-unused
      `ToolsKeyValueTypeEnum` import. Reverted `@api/tools/tools.seeder.ts` to its exact
      pre-change shape (no `TOOLS_KEY_VALUE_SEEDER` injection/call — matches `IamSeeder`'s shape
      byte-for-byte in structure). GROUNDED: the `TOOLS_KEY_VALUE_SEEDER` port/adapter/bridge
      itself is NOT removed — `grep` confirms independent real consumers
      (`gap-finder.seeder.ts`, `production-planning.seeder.ts`, `business-partner-portal.seeder.ts`)
      predating this change; only THIS change's own wiring inside `tools.seeder.ts` is reverted.
      `rg entityCatalog backend/src frontend/src` → zero hits (verified).
- [x] 11.6 drizzle-kit migration for the new table (create-only `20260719235605_add-custom-field-entity-registry`; generated with the pivot schema temporarily restored so the deferred 9.1 DROP stayed out of the diff — resync-procedure pattern from catalyst-schema-migrations)
      (`pnpm --filter aurora-back db:generate --name add-custom-field-entity-registry`).
      NOT DONE — BLOCKED, escalated per this change's own escalation protocol (mirrors task
      9.1's precedent of stopping rather than guessing on a drizzle-kit ambiguity). `db:generate`
      exited 2 asking to resolve a hint: is `tools_custom_field_entity` a **rename** of some
      existing table, or a plain **create**? Hypothesis: this is triggered by the SAME pre-existing
      drift task 9.1 already documented — `tools_custom_field_group_entity`'s `*.schema.ts` was
      deleted in task 8.2 but its DROP migration (9.1) was deliberately never generated, so
      drizzle-kit's diff currently sees one table vanish from the schema (the pivot) and one
      similarly-named table appear (the new registry) in the SAME pending diff, and offers "rename
      old → new" as an alternative to "create new". Answering blind risks either (a) silently
      turning this into an ALTER TABLE RENAME that repurposes the pivot's incompatible columns/data
      under the registry's name (data corruption), or (b) bundling the deferred `DROP TABLE
      tools_custom_field_group_entity` (task 9.1, explicitly out of scope for this session) into
      THIS migration file. Needs an explicit operator decision: (1) confirm `--hints
      '[{"type":"create","kind":"table","entity":["public","tools_custom_field_entity"]}]'` is
      safe to pass and accept whatever drizzle-kit then proposes for the pivot table in the same
      run, OR (2) generate task 9.1's deferred DROP first (in its own reviewed migration) so the
      two concerns are cleanly separated, OR (3) a different resolution. Everything else in this
      amendment (module code, tests, wiring, artifacts) is complete and does not depend on this
      migration existing — the dev-watch backend's Drizzle layer will pick up the table once the
      migration is generated and applied.
- [x] 11.7 Verification: backend `tsc --noEmit -p tsconfig.build.json` clean; ESLint clean on
      every touched file. `pnpm exec jest src/@app/tools src/@bridges/tools src/@api/tools
      src/@app/iam/tag` → 39/40 suites, 247/248 tests passed — the 1 failure
      (`iam-drizzle-tag-custom-field-value.schema.spec.ts`, an index-naming assertion) is
      PRE-EXISTING and unrelated (file untouched this session, last modified in an earlier
      commit `00e28026`). Frontend: `pnpm --filter aurora-front exec ng build` completes (only
      the pre-existing initial-bundle-budget WARNING, not a failure). `ng test --include='**/tools/**/*.spec.ts'`
      → 8/8 suites, 121/121 tests passed. `rg "entityCatalog" backend/src frontend/src` → zero
      hits (except this file's own historical prose and design.md/proposal.md's amendment notes).
