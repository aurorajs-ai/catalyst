## Context

See proposal.md — Why. Measured state of the generator (paths relative to `packages/cli/src/`):

- **Where an exclusion is decided.** `generator/utils/path-allowed.ts:8-107` `OPERATIONS_PATTERN_PATHS` maps each operation to its artifact paths; `create` (`:20-29`) lists the `@api` controller and resolver (+ specs) and the `@app` create handler and service (+ specs). `isPathAllowedByExclusions` (`:152`) and `isFilePathAllowed` (`:198`, called from `generator/engine/file-manager.ts:202,234` and `generator/domain/declared-surface.ts:153`) answer "is this path emitted"; the loop at `:225-227` silently skips an operation with no pattern entry. `generator/domain/property-filters.ts:934` `isOperationExcluded` (a `.includes` at `:938`) and `:1013` `isAllowPath` are what templates call; `:988-1004` `isFormComponentEmitted` combines `create` and `updateById`. Nearly every reader goes through these three functions.
- **Which operations have which layers.** From `OPERATIONS_PATTERN_PATHS`: `count`, `sum`, `max`, `min`, `create`, `createBatch`, `update`, `delete`, `getRaw`, `upsert` have `@api` and `@app` entries; `updateAndIncrement` has `@app` only (`:84-89`); `updateById`, `deleteById`, `get`, `find`, `findById`, `paginate` have NO entry — as plain strings they only reach the frontend (`updateById`, `deleteById`) or nothing. The frontend gates `create`, `createBatch`, `updateById`, `update`, `deleteById`, `delete`.
- **Frontend readers of `create`.** Routes: `generator/engine/code-writer/code-writer.ts:1270-1300` drops `<mod>/new` and `<mod>/new/:id/:langId`. Templates under `templates/codegen/frontend/module/__module_name__/`: `data-access/__module_name__.graphql.ts.eta:38-43,50,265`, `data-access/__module_name__.detail-config.ts.eta:15-19,30`, `data-access/__module_name__.resolvers.ts.eta:252`, `features/__module_name__-list.component.ts.eta:39,56,193,203,324-329,385,806`.
- **Backend readers.** `templates/codegen/backend/@app/__module_name__/index.ts.eta` gates the create service (`:50,164,341`) and handler (`:106,225,283`) separately through `isAllowPath`; `@api/__module_name__/index.ts.eta`, `@api/__module_name__/dto/index.ts.eta:5` and the SDL `.graphql.eta` (`isAllowedResolver('create', …resolver.ts)` at `:261`) gate by the `@api` paths.
- **Call chain that must survive.** `@api` resolver/controller → `@app` handler `.main()` (plain `@Injectable()`, adds `@ApplySchema` sanitizing, `@EmitEvent`; no command bus in generated code) → `@app` service `.main()`. The state-machine ports inject the create service directly: `backend/src/@bridges/tools/state-machine/adapters/tools-state-machine-registrar.adapter.ts:48-49,73,92` and `tools-state-machine-transitioner.adapter.ts:29,59,138` (BR-TOOLS-STATE-MACHINE-004, -005).
- **Guards on full exclusion.** `generator/handlers/back.handler.ts:88` (masked ⇒ `getRaw`), `:175-190` (tenant ⇒ `getRaw`, `upsert`); `generator/domain/schema-loader.ts:361-376` (`createOnly` ⇒ `upsert`, `.includes` at `:371`) inside `validatePropertyFlags` (`:461-478`), which the sheets pull also calls (`sheets/sync/sheet-to-yaml.ts:332-351`); `generator/handlers/front.handler.ts:773-795` (`EXCLUDABLE_STANDARD_OPERATIONS` collision check).
- **Loader and types.** `schema-loader.ts:137,256,262` (`Array.isArray → string[]`), `:420,478,713,765-767`. `string[]` is declared at `generator/domain/model.ts:283,304,399`, `sheets/domain/types.ts:18,103`, `generator/engine/file-manager.ts:50`, `code-writer.ts:111,168`.
- **Untouched by design.** The sheets never serialize the key (`sheets/sync/sheet-to-yaml.ts:305-308`); the `...existingSchema` spread (`:258-260`) preserves object items; `:327-328` writes `['upsert']` on new pivots. `generator/engine/lock-file.ts` does not read the key.
- **Current workaround.** `blueprint/tools/state-machine-machine.aurora.yaml:71-79` (and `-category`, `-history`) list the `@api` create controller/resolver/DTO and the `@app` create handler in `excludedFiles`; `create` is not in their `excludedOperations`. Their frontend under `frontend/src/app/domains/admin/apps/tools/` was hand-edited (`tools.routes.ts:215-236` without `/new`, no `createMutation`, no `mutationCreateObject`) while keeping the `@aurora-catalyst-generated` header and no `.origin`.
- **The create DTO is outside the exclusion today.** `dto/<bc>-create-<mod>.dto.ts` has no entry in `OPERATIONS_PATTERN_PATHS.create`, so a plain `create` exclusion still emits and exports it: `backend/src/@api/o-auth/access-token/dto/o-auth-create-access-token.dto.ts` exists and is re-exported by its barrels, and no other file consumes it. The `<Bc>Create<Mod>Input` SDL type is emitted unconditionally; the create service imports it from `@api/graphql`.
- **Grammar.** `/Users/carlos/Projects/aurora/aurora-json-schema/aurora-2.0.json:441-478` `excludedOperationDefinition` (array of enum strings), referenced at `:633-635` and `:750-752`.

## Goals / Non-Goals

**Goals:**

- One resolved representation of `excludedOperations` per run, read by every emission site.
- The same layer decision for the file walk, the barrels, the SDL and the frontend.
- Byte-identical output for every existing YAML.

**Non-Goals:**

- Giving `updateById`, `deleteById`, `get`, `find`, `findById` or `paginate` backend artifacts in `OPERATIONS_PATTERN_PATHS` (their plain-string meaning stays frontend-only or inert).
- Warning on unknown plain operation names (today's silent skip at `path-allowed.ts:225-227` is kept; no incident behind changing it).
- Migrating the state-machine `deleteById` / `updateById` entries in `excludedFiles` (kept as they are).
- Serializing the qualified form through Google Sheets.
- Publishing `aurora-2.1.json` to SchemaStore (a human step).

## Decisions

### D1 — Three layers: `api`, `app`, `ui`; the handler belongs to `app`

`api` = the operation's `@api` controller, resolver and SDL mutation field, as gated today by the `@api` entries of `OPERATIONS_PATTERN_PATHS` (plus the barrel entries those paths gate). `app` = the `@app` handler AND service. `ui` = every frontend emission.

The handler is the application use case — it sanitizes with `@ApplySchema` and emits events — not an API piece. Consequence: the three state-machine modules get their create handler back from the generator; nothing calls it, it compiles, and `excludedFiles` stays available to drop it.

Rejected: a fourth `handler` layer (a vocabulary for one case nobody has asked for); the handler in `api` (it would drop sanitizing and event emission for any internal caller that later wants the use case).

**The create DTO is outside every layer (decided).** `api` is exactly today's `@api` entries of `OPERATIONS_PATTERN_PATHS` — the controller, the resolver and the SDL mutation field they gate — with no DTO pattern added. Reason: a plain `create` already emits the DTO today (Context), so adding it would change the output of the 8 plain-`create` YAMLs and a plain string would no longer equal its all-layers qualified form (D3, T-221 AC #4). The three state-machine YAMLs therefore keep their `dto/tools-create-<module>.dto.ts` line in `excludedFiles`. Rejected: adding the DTO to the `create` pattern entry (breaks D3 for every existing plain-`create` module).

### D2 — Validate at load, resolve on read through one function; helpers answer per layer

The loader validates `excludedOperations` (a malformed entry fails before anything is written) and stores nothing. One pure function, `excludedLayersOf`, resolves the declared list into a per-operation set of excluded layers (a plain map of operation → layer list); the exclusion helpers call it and the handler options carry its result. A plain string expands to every layer the operation supports (D4 table).

- `isOperationExcluded(schema, op, layer?)`: with a layer, answers for that layer — the frontend gates, the route writer and `isFormComponentEmitted` ask `ui`. Without a layer it answers "excluded from ALL of the operation's layers", which is exactly the semantics the guards need (D6).
- `isPathAllowedByExclusions` / `isFilePathAllowed` derive the layer from the path prefix (`src/@api/` → `api`, `src/@app/` → `app`) and suppress a pattern path only when its operation is excluded from that layer.
- Call sites keep their shape: templates keep calling `isAllowPath(schema, 'create', …path)` and `isOperationExcluded(schema, 'create')`; only the frontend readers add the `'ui'` argument.

The raw YAML value stays untouched on the schema for anything that re-serializes it (the sheets spread); the resolved map is what the generator reads, recomputed from the declared list on every read (the lists are tiny), so a copy of a schema with a swapped list never carries a stale answer. The `string[]` declarations in `model.ts`, `file-manager.ts`, `code-writer.ts` and `sheets/domain/types.ts` widen to the item union (raw) or the resolved type (generator side) — no `as unknown as` (HR-ACL-001).

Rejected: caching the resolved map on the schema (hidden derived state that goes stale on a copy); each reader parsing the raw list (the drift `isFormComponentEmitted` was created to end); a second YAML key such as `excludedLayers` (two keys that must agree on the same operation).

### D3 — A plain string keeps its meaning

A plain string equals the qualified entry listing every layer the operation has. The 8 YAMLs that exclude `create` today (`blueprint/northwind/shipment`, `blueprint/o-auth/access-token`, `blueprint/o-auth/refresh-token`, `blueprint/sap-integration/sap-event-log`, `blueprint/sap-integration/sap-sync-error`, `blueprint/tools/migration`, `blueprint/tools/procedure`, `blueprint/iam/user`) and every other module generate byte-identical output (T-221 AC #4). Proof by test: capture the pre-change emission of a plain-`create` fixture module (backend file set, `@app`/`@api` barrels, SDL, frontend documents, detail-config, list component, routes) as a stored expectation BEFORE touching the generator, then assert the post-change output equals it and equals the output of `{ operation: create, layers: [api, app, ui] }`.

### D4 — A layer the operation does not have is a load-time error

The supported-layers table is derived, not hand-written: `api`/`app` from the `@api`/`@app` prefixes of each `OPERATIONS_PATTERN_PATHS` entry, `ui` from one declared list of frontend-gated operations (`create`, `createBatch`, `updateById`, `update`, `deleteById`, `delete`) that the frontend readers also use. Loading fails, naming the module, the entry and the supported layers, for an unsupported layer (`{ operation: deleteById, layers: [api] }`, `{ operation: count, layers: [ui] }`), an unknown layer name, an unknown operation in a qualified entry, and a malformed entry (missing key, extra key, empty or non-list `layers`).

This repairs the declaration where it is born: without it `{ operation: deleteById, layers: [api] }` would generate as if absent. It is not a downstream net — it rejects the input the developer wrote, at the moment he wrote it, with the fix in the message.

### D5 — No guard for incoherent combinations

`[app]` alone leaves an emitted resolver importing a missing handler: `tsc` fails at the consumer. `[api]` without `ui` leaves the frontend calling a missing mutation: the frontend build (`graphql-codegen` document validation) fails. Both are visible at a glance and are the developer's declaration (golden rule 1: the YAML declares, the framework never infers; golden rule 2: no safety net over a visible problem).

### D6 — Existing guards keep requiring FULL exclusion

The masked ⇒ `getRaw`, tenant ⇒ `getRaw`/`upsert`, `createOnly` ⇒ `upsert` guards and the `additionalApis` collision check call `isOperationExcluded` without a layer, i.e. "excluded from every layer". A partial exclusion leaves part of the guarded surface emitted, which is what each guard exists to prevent. For the collision check this keeps the guard never narrower than what the run emits; the accepted cost is an abort on a collision whose document a `ui`-excluded operation would not emit (remedy: rename the `additionalApi` or exclude fully). `schema-loader.ts:371` moves from `.includes('upsert')` to the same full-exclusion reading, so the sheets pull (`sheet-to-yaml.ts:332-351`) keeps validating with the same rule.

### D7 — Grammar `aurora-2.1.json` in the external repository

New file `aurora-2.1.json` (`$id` = its filename per that repo's CLAUDE.md), copy of 2.0 with `excludedOperationDefinition.items` = `oneOf [ <operation enum>, { type: object, required: [operation, layers], additionalProperties: false, properties: { operation: <operation enum>, layers: { type: array, minItems: 1, uniqueItems: true, items: { enum: [api, app, ui] } } } } ]`. Positive fixtures in `test/aurora-2.1/`, negative in `negative_test/aurora-2.1/` (unknown layer, empty `layers`, missing `layers`, extra key), each starting with `# yaml-language-server: $schema=../../schemas/json/aurora-2.1.json`; `catalog.json` gains `"2.1"`. `.claude/skills/catalyst-cli/references/schema-versioning.md` states that a grown vocabulary is a version bump, so 2.0 is not edited. Validation needs a SchemaStore clone (`node cli.js check`); publishing (`npm run publish:schemastore -- --version=2.1 …`) is outward-facing and stays with the human. The grammar cannot express "layers the operation supports"; D4 keeps that check.

### D8 — Documentation where the next reader looks

`.claude/skills/catalyst-schema/types-reference.md` documents the qualified form, the three layers, the plain-string equivalence, the load-time errors and the "declare coherent layers yourself" responsibility. Its copy under `packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema/types-reference.md` is a generated mirror: it is refreshed with `node scripts/packager/publish.mjs`, never edited by hand (the CI drift gate fails otherwise).

### D9 — State-machine migration through the generator

The three YAMLs replace their workaround with `- operation: create\n    layers: [api, ui]` and drop the create entries from `excludedFiles` (keeping `deleteById` / `updateById` entries). The modules are regenerated with the local binary (`node <worktree>/packages/cli/bin/run.js generate back|front module --name=tools/<module> --force` after `pnpm cli:build`), and every `.origin` is reconciled one file at a time, relevance first (HR-CODEGEN-001, `catalyst-cli` skill). The bounded-context files (`tools.seed.ts`, `tools.navigation.ts`, `tools-icons.providers.ts`) are reverted unless a change belongs to this work. Registration through the barrels keeps HR-BARRELS-002; no parallel module is created (HR-MODULES-001).

### D10 — Test strategy and runner

TDD for every generator change (red → green → refactor). Runner: `pnpm cli:test` for the full suite; a single file with `cd packages/cli && OCLIF_TEST_ROOT="$(pwd)" pnpm exec mocha --forbid-only <test file>` (the `test` script is mocha over a quoted glob, so appending a path to `pnpm cli:test` still runs everything). Once per worktree: `pnpm --dir packages/cli install`. Suites extended: `test/generator/utils/path-allowed.test.ts`, `test/generator/domain/property-filters.test.ts`, `test/generator/domain/schema-loader.test.ts`, `test/codegen/frontend/create-operation-gate.test.ts`, `test/codegen/frontend/graphql-documents-excluded-operations.test.ts`, `test/codegen/frontend/list-detail-config-excluded-operations.test.ts`, `test/generator/engine/code-writer/code-writer-routes.test.ts`, and a new case in the pattern of `test/codegen/backend/aggregation-app-barrel-handlers.test.ts` for the `@app` barrel with service and handler kept and the `@api` barrel without create. Regenerated files (`@aurora-catalyst-generated`) are not TDD'd; they are verified by type-check and build.

## Risks / Trade-offs

- [A reader keeps calling the raw list with `.includes`] → every reader goes through `isOperationExcluded` / `isAllowPath`, so a raw `.includes(op)` over the declared list would show up in review; the D3 equality test catches any output drift.
- [Qualified entries reach a code path that expects strings (sheets, lock file)] → measured: sheets never serialize the key and the spread preserves objects; the lock file does not read it.
- [The collision guard aborts on a collision that cannot occur for a `ui`-excluded operation] → accepted (D6); remedy in the error message.
- [Regenerating the state-machine modules pulls unrelated template drift] → per-file `.origin` reconciliation, relevance first; drift is rejected, not adopted as a rider.
- [`aurora-2.1.json` is not yet on SchemaStore when the YAMLs use the qualified form] → editors pinned to 2.0 flag the object items; the generator is the authority and validates at load. The human publishes 2.1.

## Migration Plan

No consumer migration: plain strings keep their meaning. The three state-machine YAMLs are migrated in this change. Rollback: revert the commit; the state-machine YAMLs return to the `excludedFiles` workaround.
