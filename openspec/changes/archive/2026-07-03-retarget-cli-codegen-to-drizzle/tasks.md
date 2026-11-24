<!--
TDD IS ACTIVE for this change (Complex tier, hand-written generator + template code).
Follow superpowers:test-driven-development (red → green → refactor): write the FAILING
test first, see it fail, THEN the implementation.
Test runners (scope them — never run the whole suite):
  - CLI (aurora-catalyst-cli): pnpm exec mocha "test/<path>.test.ts"   (Mocha + Chai)
    Template tests render to a string and assert with expect(rendered).to.include(...) /
    .to.not.match(...) over *.aurora.yaml fixtures under test/codegen/backend/__fixtures__/.
    No golden/snapshot infra — assert the presence of Drizzle tokens AND the ABSENCE of
    Sequelize tokens (@Table, DataTypes., SequelizeModule.forFeature, .$add(, updateOnDuplicate).
    Rebuild is NOT needed for test/** or template render tests; it IS needed to dev-run the CLI
    (pnpm build copies src/templates → dist/).
  - core-back (aurora-core-back, groups 11.*): pnpm test -- <file>   (jest + ts-jest, mock db)
Gates (fresh context, before commit/PR):
  - /security-review — OMITTED, justified (see 13): F2 touches no security surface; the DSL
    whitelist validator lives in aurora-core-back and is NOT modified. Re-activate only if
    implementation touches auth/guards/secrets/raw queries.
  - judgment-day — Complex-tier verification gate (blind dual review → fix → re-judge). Must
    judge TEST QUALITY (a test that still passes with Sequelize emitted is tautological).
-->

## 1. Test scaffolding for the re-target

- [x] 1.1 Identify or create a representative `*.aurora.yaml` fixture under `test/codegen/backend/__fixtures__/blueprint/` that exercises relations (one-to-many + many-to-one), a many-to-many (with pivot), indexes, and enum/array/jsonb columns — the same module the sandbox (group 12) will regen.
- [x] 1.2 [TEST] Add the "no Sequelize token" assertion helper the template tests share (asserts absence of `@Table`, `DataTypes.`, `SequelizeModule.forFeature`, `.$add(`, `.$set(`, `updateOnDuplicate`, `SequelizeCatalystRepository`).

## 2. Type map — Drizzle columns for every PropertyType

- [x] 2.1 [TEST] Write failing tests for a `getDrizzleColumn`/`getPropertyDrizzleColumn` (in `src/generator/domain/property-mappers.ts`): every PropertyType (id, varchar, char, text, int, bigint, smallint, decimal, float, boolean, date, dateTime, timestamp, enum, array, json, jsonb, blob\*, encrypted, password) maps to the expected Drizzle column; timestamp/date columns carry `mode: 'string'`; `encrypted`→text, `password`→varchar.
- [x] 2.2 [IMPL] Replace `SEQUELIZE_TYPES` in `src/generator/domain/config.ts` with the Drizzle column builder map and re-point `property-mappers.ts` (`getSequelizeType`/`getPropertySequelizeType` → Drizzle equivalents). Make 2.1 green.

## 3. Relation predicates and filters

- [x] 3.1 [TEST] Write failing tests for the Drizzle relation predicates/filters (successors of `hasColumnDecorator`/`hasHasOneDecorator`/`hasBelongsToDecorator`/`hasHasManyDecorator`/`hasBelongsToManyDecorator` in `property-predicates.ts` and the plural variants in `property-filters.ts`): correct classification of one-to-one/many-to-one/one-to-many/many-to-many.
- [x] 3.2 [IMPL] Re-conceptualize the predicates/filters to the Drizzle relation vocabulary, preserving re-exported aliases where consumers exist. Make 3.1 green.

## 4. Indexes — Drizzle index builders

- [x] 4.1 [TEST] Write a failing test for the index builder (successor of `indexesManager()` in `src/generator/utils/code-gen.ts`): a unique index emits `uniqueIndex()`, a plain index emits `index()`, no `@Table` `indexes:` array.
- [x] 4.2 [IMPL] Replace `indexesManager()`'s Sequelize array emission with the Drizzle `index()`/`uniqueIndex()` builder. Make 4.1 green.

## 5. pgTable schema template + per-BC defineRelations assembly

- [x] 5.1 [TEST] Write failing render tests for the new `infrastructure/drizzle/*.schema.ts.eta`: emits a `pgTable` (columns + composite PK), denormalized `<field>Ids` array columns, a pivot `pgTable` for m2m, Drizzle indexes; no Sequelize tokens.
- [x] 5.2 [IMPL] Author the `pgTable` schema template (successor of the Sequelize model template) under `src/templates/codegen/backend/@app/__module_name__/infrastructure/drizzle/`. Make 5.1 green.
- [x] 5.3 [TEST] Write failing tests for the per-BC `defineRelations` assembly emission and its idempotent incremental update (regen one module → only its entry upserts; regen twice → identical output).
- [x] 5.4 [IMPL] Emit the per-BC relations assembly file and its update path. Make 5.3 green.

## 6. Drizzle repository template + m2m pivot writes

- [x] 6.1 [TEST] Write failing render tests for the repository template: extends `DrizzleCatalystRepository`, named `<Bc>Drizzle<Mod>Repository`, no `@InjectModel`; m2m persistence emits explicit pivot-table writes (create inserts pivot rows; update diffs added/removed) on the threaded transaction; no `.$add`/`.$set`.
- [x] 6.2 [IMPL] Re-point the repository template to Drizzle with the explicit pivot-write logic (D2 — inline; flag a `DrizzleCatalystRepository` helper as a small core-back task only if the pivot pattern proves identical and voluminous across the write paths). Make 6.1 green. (Decision: kept inline — only 2 write paths, create=insert-only vs update=diff, not identical/voluminous enough to warrant a core-back helper.)

## 7. @api module, barrel, application services, seeder

- [x] 7.1 [TEST] Write failing render tests: the `@api/__bounded_context_name__.module.ts.eta` wires Drizzle (no `SequelizeModule.forFeature`); the barrel `index.ts.eta` exports `<Bc>Drizzle<Mod>Repository`; the 17 application-service templates import/inject the Drizzle repository name.
- [x] 7.2 [IMPL] Re-point the `@api` module, the barrel, and the 17 application-service templates. Make 7.1 green.
- [x] 7.3 [TEST] Extend the seeder render test (`test/codegen/backend/seeder-dedup-by-natural-key.test.ts`): the `.seeder.ts.eta` expresses upsert via `conflictTarget`, no `updateOnDuplicate`/`conflictAttributes`.
- [x] 7.4 [IMPL] Re-point the seeder template to the F1 `conflictTarget` upsert; if the `IIamBoundedContextSeeder` port option types need widening, flag it as a small core-back task. Make 7.3 green. (Verified: `RepositoryOptions` in core-back already has a `[key: string]: unknown` index signature — no widening needed.)

## 8. code-writer — new AST anchor

- [x] 8.1 [TEST] Write failing unit tests for the code-writer over a synthetic source file: registration upserts into the stably-named exported schema anchor (not `SequelizeModule.forFeature`); the first module of a BC does NOT throw; `generateBackAppBoundedContextReferences` emits `<Bc>Drizzle<Mod>Repository`; registration is idempotent.
- [x] 8.2 [IMPL] Rewrite `getModelArrayArgument()` + `declareBackApplicationItemsInModule()` to the new anchor and re-point `generateBackAppBoundedContextReferences()` naming in `src/generator/engine/code-writer/code-writer.ts`. Make 8.1 green. (New `declareBackSchemaInBcRelations()` on CodeWriter is the single registration path — the group-5 handler-side upsert was consolidated into it; relations-file imports fixed to `@app/<bc>/<mod>` barrels; dead `<Bc>Models` aggregator dropped from the `@app/index.ts.eta` scaffold.)

## 9. GraphQL / REST query contract

- [x] 9.1 [TEST] Write failing render tests: the `*.graphql.eta` and REST controllers declare the `query`/`constraint` args with the Aurora Query DSL input type (`AuroraQueryStatementInput`), preserving arg names; no Sequelize-shaped `QueryStatement` reference in the emitted args.
- [x] 9.2 [IMPL] Re-point the GraphQL/REST templates' arg type to the DSL input; leave the module-level `core.graphql` definition swap to F3. Make 9.1 green. (SDL args → `AuroraQueryStatementInput`; resolver/controller TS args → `AuroraQueryStatement` from core-back — the graphql-codegen TS input type does not exist until F3 regenerates `@api/graphql`; Swagger `@ApiQuery` `type:` → `Object` because the DSL statement is an interface, not a class.)

## 10. Dead code removal

- [x] 10.1 [IMPL] Delete `src/generator/engine/code-writer/export-references.ts` (unreferenced `declareBackAppItemsExports`/`declareBackApiItemsExports`); confirm no imports remain.
- [x] 10.2 [IMPL] Remove `back.handler.ts::generateAppI18nFiles` and its call site (no-op path; `backend/i18n-@app` does not exist).
- [x] 10.3 [TEST+IMPL] Remove the `hasI18nProperties` branches from the re-targeted templates (schema/barrel/create-service) referencing `<Aggregate>I18nModel`/`<Bc>Sequelize<Mod>I18nRepository`/`coreAddI18nConstraintService`; add a render test proving a schema with `isI18n: true` emits no reference to those non-emitted classes. Drop `hasI18nProperties` if no consumer remains. (Removed from ALL 56 backend codegen templates + deleted the two i18n partials; `hasI18nProperties` KEPT — live TS consumers remain in `handler-utils.ts`/`front.handler.ts`/`back.handler.ts` for the `isI18n` template-data flag.)

## 11. core-back obligations deferred from F1 (in aurora-core-back)

- [x] 11.1 [TEST] Write a failing test (aurora-core-back, `pnpm test -- <file>`, mock db) for `DrizzleCriteria`: a DSL date filter with `cQMetadata.timezone` present is normalized by that timezone before the `where` is compiled (closes limitation (f)).
- [x] 11.2 [IMPL] Thread `cQMetadata.timezone` through the DSL date-filter handling in `DrizzleCriteria.implements()` (stop ignoring `cQMetadata`). Make 11.1 green. (Mirrors `setSequelizeFunctions` semantics: values matching `DateTime.isTimestamp` re-interpreted from `cQMetadata.timezone` into `process.env.TZ`; arrays element-wise; relation-node wheres included.)
- [x] 11.3 [TEST] Write a failing test for `attachRelations` in `drizzle-base.repository.ts`: a table with a composite or non-`id` primary key re-attaches its relation on the core-fallback path instead of silently skipping (closes limitation (b)).
- [x] 11.4 [IMPL] Resolve the primary key from table metadata (non-deprecated column accessor — `getTableColumns` is deprecated in rc.4) in `attachRelations`. Make 11.3 green. (`getColumns` + `getTableConfig` for composite PKs, matched by DB column name — PK config holds column copies, not identical references; also migrated the two pre-existing `getTableColumns` call sites in `drizzle-base.repository.ts`/`drizzle.criteria.ts` per the deprecation.)

## 12. Sandbox verification (representative module against the F1 engine)

- [x] 12.1 Regenerate the representative module (group 1.1) into a throwaway sandbox OUTSIDE the real consumer, with the F1 `@aurorajs.dev/core-back` linked and a minimal Aurora Query DSL input definition supplied locally (D6/D8). Do NOT touch `aurora-catalyst`. (Sandbox in the session scratchpad: rendered schema+repository for `iam/drizzle-showcase` + its pivot, the per-BC relations assembly, minimal `@api/graphql` stand-ins, core-back linked via symlinked node_modules; siblings `iam/role`/`iam/application` registered as minimal entries — the relations file only compiles once EVERY referenced BC module is registered, an F3 cutover-order note.)
- [x] 12.2 Verify GREEN: `tsc` compiles the emitted module against the F1 engine, and the module's tests (emitted `--tests` or a repository smoke mocking `db`) pass. Record findings; discard the sandbox (it does not ship). (GREEN: tsc exit 0; runtime smoke passed — `defineRelations` EXECUTES, m2m `.through()` accepted, create() = aggregate insert + explicit pivot writes, updateById() = pivot diff. EMPIRICAL FIX fed back into the builder: a bare `r.many.<target>()` throws at runtime unless the target declares the reverse relation, so one-to-many entries now emit explicit `from`/`to` (`from: r.<own>.id`, `to: r.<target>.<relationship.key>`) — self-contained, no reverse-side coupling. Sandbox discarded.)

## 13. Security review (fresh context) — justified omission

- [x] 13.1 Confirm the diff touches no security surface (no auth/guards/secrets/raw queries; templates emit no validators; the DSL whitelist validator in aurora-core-back is untouched). Record the justification; if the confirmation fails (any security surface was touched), run `/security-review` in FRESH context and fix confirmed findings before group 14.

## 14. Verification gate (fresh context, before archive)

- [x] 14.1 Run `judgment-day` (Complex tier) in FRESH context (blind dual review → fix confirmed issues → re-judge). The review MUST judge test QUALITY: each new test must FAIL if its covered logic breaks (a test that still passes while a template emits Sequelize is tautological).
