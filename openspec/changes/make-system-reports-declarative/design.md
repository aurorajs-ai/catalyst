## Context

The proposal fixes the WHAT: declaring `systemReports` on a cube becomes mandatory
(≥1), the runtime-fabricated minimal report disappears, the reporting seed consolidates
onto the project's standard convention (`reporting.seed.ts` data + `reporting.seeder.ts`
`seedAll`), and the single existing cube is migrated to declare its instance explicitly.

Two decisions were deferred here. This design resolves both against the real code, then
specifies the mechanical changes (validator, type, orphan reconciliation, cube migration,
skill) and the TDD posture.

Grounding facts verified in code:

- The heavy loader today is `ReportingSystemReportsSeeder`
  (`backend/src/@app/reporting/report/infrastructure/seeds/reporting-system-reports.seed.ts`,
  407 lines) — a hand-written `@Injectable` implementing `OnApplicationBootstrap`, injecting
  the `AURORA_REPORT` token plus seven reporting services via string tokens declared in
  `@api/reporting/reporting.module.ts:89-150`.
- The `AURORA_REPORT` cubes are visible to any provider of `ReportingModule` because
  `ReportEngineModule.forFeature([accountsByRoleCube])` co-locates the token in that module's
  DI scope (`reporting.module.ts:60`). The current seeder relies on exactly this.
- The IAM `seedAll` upsert is NOT special reporting machinery: the adapter
  (`@bridges/iam/permission/adapters/iam-permission-seeder.adapter.ts:10-15`) just calls
  `handler.main(items, { repositoryOptions: options })`; the generated service
  (`iam-create-permissions.service.ts:14-18`) calls `repository.insert(payload, { insertOptions: handlerMeta?.repositoryOptions })`.
  The upsert lives in Sequelize `bulkCreate` reading `updateOnDuplicate` + `conflictAttributes`
  off `RepositoryOptions`. Cross-BC ports exist there ONLY because o-auth/reporting write INTO
  iam; `report-category` is reporting's own aggregate, so no bridge applies.
- `ReportingSequelizeReportCategoryRepository` extends `SequelizeCatalystRepository`
  (`reporting-sequelize-report-category.repository.ts:17`), so `insert(items, { insertOptions })`
  (bulk-upsert) is already available by inheritance.
- `report-category.aurora.yaml` unique index on `name` (line 37) backs `conflictAttributes: ['name']`.

## Decisions

### D1 — The heavy loading logic lives in a hand-written collaborator service, invoked from the generated seeder

**Decision.** Create a hand-written `ReportingSystemReportLoaderService` at
`backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.ts`
(plain `@Injectable`, NO `OnApplicationBootstrap`), exposing `async load(): Promise<void>`.
It owns everything the current 407-line seeder does EXCEPT category insertion: inject the
`AURORA_REPORT` cubes, the reporting report/favorite services, AND the report-category **get**
service (to resolve the `name → id` map from the DB — see the note under D2), derive report rows
from each cube's declared `systemReports`, upsert them (find-or-create by
`{ definitionKey, name, isSystem: true }`), and reconcile orphans (favorites deleted first).
The generated `@api/reporting/reporting.seeder.ts` keeps `OnApplicationBootstrap`, seeds
categories (D2), then invokes `await this.systemReportLoader.load()` — added as
region-fenced lines. `ReportingSystemReportsSeeder` and its `.spec.ts` are deleted; the loader
is registered as a provider in `ReportingModule` (region-fenced), replacing it.

**Rationale.**

- Honors the user's "montamos la lógica en el seeder": the seeder remains the bootstrap
  orchestration entry-point that runs the loading. "In the seeder" means the seed flow drives
  it, not that 200 lines of algorithm are pasted into a regenerable file.
- Keeps the heavy logic in OWNED, TDD-able code. This is a **Complex** tier change with TDD
  mandatory for hand-written logic; a plain injectable with mocked services is trivially
  unit-testable (the deleted `.spec.ts` proves the surface is testable). Logic embedded inside a
  generated `OnApplicationBootstrap` file cannot be TDD'd cleanly and would be excluded from the
  gate as generated code — the worst outcome for a favorites-first-delete invariant.
- `catalyst-project-structure` "infrastructure-only (cron, retention, background tasks)" branch
  routes a BC-owned bootstrap/background service to `@app/<bc>/shared/services/`, registered
  provider-only in the BC module. Real precedent cited there:
  `@app/o-auth/shared/services/token-retention.service.ts`. Placing it in `@app/reporting`
  avoids the `@aurora → @app` inversion **HR-PORTS-001** forbids (the loader is `@app`, and it
  imports reporting services intra-BC + the `AURORA_REPORT` engine token, never upward).
- The `.origin` three-way merge is happiest when generated files carry a couple of stable fenced
  lines (an import, a constructor param, a call) rather than an evolving algorithm. This mirrors
  how `reporting.seed.ts` already fences `permissions` customizations
  (`reporting.seed.ts:23-30`).

**Harness rules honored.** **HR-CODEGEN-001** COMPLY — `reporting.seeder.ts` /
`reporting.module.ts` edited directly with fences, no shadow file; the deleted
`reporting-system-reports.seed.ts` is hand-written, not generated. **HR-MODULES-001** COMPLY —
no parallel composition root; loader is a provider in the existing generated module.
**HR-PORTS-001** COMPLY — no cross-layer/upward import. **HR-ACL-001** COMPLY — the preexisting
`{ where: {...} } as any` narrowing on domain-service inputs (seed file lines 147, 279, 357,
382) is NOT the content-blocked `as unknown as` double cast; it is carried over unchanged.

**Injection detail.** The loader injects the concrete `@app/reporting/report` and
`@app/reporting/report-favorite` service classes directly (intra-BC DI), dropping the
`REPORTING_*` string-token indirection the old seeder used — those tokens exist to break
`@api → @app` cycles for the catalog handler, not for an `@app`-resident service. If a barrel
import cycle surfaces at wiring time (see memory "Barrel cycle metatype crash"), fall back to
deep-file imports or reuse the existing string tokens; this is a wiring detail, not a design
change.

### D2 — A reporting-internal bulk-upsert seed service, NOT a cross-BC port and NOT a new CLI batch endpoint

**Decision.** Add a small hand-written service
`ReportingSeedReportCategoriesService` at
`backend/src/@app/reporting/report-category/application/create/reporting-seed-report-categories.service.ts`,
injecting `ReportingSequelizeReportCategoryRepository` and OWNING the insert-only policy
internally (no `options` parameter — the service, not the caller, guarantees INSERT-ONLY so the
invariant lives in tested code):

```ts
async seedAll(categories: ReportingCreateReportCategoryInput[]): Promise<void> {
  await this.repository.insert(categories, { insertOptions: { ignoreDuplicates: true } });
}
```

The generated `reporting.seeder.ts` calls it (region-fenced) — INSERT-ONLY is enforced by the
service, so the call site carries no options (create missing categories, never overwrite an
operator's edits):

```ts
await this.seedReportCategoriesService.seedAll(reportCategories);
```

> Insert-only is a deliberate ownership choice (confirmed with the user): `report-category`
> is an operator-editable CRUD entity (`reportCategory.update` permission exists), NOT a
> code-owned `isSystem` row — so the palette is the INITIAL seed, not an authoritative source
> the boot re-imposes. Verified at apply: `RepositoryOptions` accepts `ignoreDuplicates` (its
> `[key: string]: unknown` index signature) and `insert` forwards it to Sequelize `bulkCreate`
> (→ `ON CONFLICT DO NOTHING`). The service hard-codes it; `updateOnDuplicate` is never used for
> categories.

`reportCategories` is a new static array (fixed deterministic UUIDs, colors from today's
`CATEGORY_PALETTE`) added to `@app/reporting/reporting.seed.ts` inside a `#region customizations`
fence, exactly mirroring the existing `permissions` array. The service is registered as a
provider in `ReportingModule`.

**Rationale.**

- The signature matches the REAL upsert mechanism verified upstream: `repository.insert(items,
  { insertOptions })` where `RepositoryOptions.updateOnDuplicate` + `conflictAttributes` drive
  Sequelize `bulkCreate`. It is the same call `IamCreatePermissionsService` makes
  (`iam-create-permissions.service.ts:15-17`) — no invented API.
- **Rejects the "port" flavor of option (b).** Ports/bridges (`catalyst-cross-bounded-context-ports`)
  are EXCLUSIVELY for cross-BC access. `report-category` is reporting's own aggregate; the seeder
  (`@api/reporting`) → service (`@app/reporting`) call is intra-BC plain DI. Wrapping it in a
  bridge would be cargo-culting the IAM shape and would VIOLATE the "when NOT to apply" clause of
  that skill. **HR-BRIDGES-001** COMPLY precisely because we do NOT add a bridge here.
- **Rejects enabling the CLI `createBatch` operation** (removing it from
  `report-category.aurora.yaml:80-88` `excludedOperations`). That would be the purest schema-first
  path and would generate a `ReportingCreateReportCategoriesHandler`/`Service` mirroring IAM — but
  it also emits a controller + resolver + DTO, i.e. a new `createReportCategories` GraphQL mutation
  and REST route. The proposal scopes GraphQL contract changes OUT ("Cambios ... en el contrato
  GraphQL" — proposal "Fuera de alcance"). A seed-only need must not widen the public surface.
- **Rejects mutating the generated `ReportingCreateReportCategoryService`** (option (a) literal).
  Its `main` is `@aurora-catalyst-generated` and single-item; adding a bulk method there puts
  hand-written logic into a regenerable file (same anti-pattern D1 avoids). A NEW sibling service
  file is owned, TDD-able, and survives regen untouched.
- Insert-only (`ignoreDuplicates: true`) seeds a category only when its `name` is absent, using the
  existing unique index on `name`; existing rows — including any operator color edit — are left
  untouched. Fixed UUIDs make reseeds a no-op for already-present categories.

**Category map for the loader.** The loader resolves the `name → id` map by READING categories
back from the DB (one `get` via `ReportingGetReportCategoriesService`, inside `resolveCategoryIdByName()`),
NOT from the static array. This is load-bearing: because seeding is insert-only, a DB already
seeded by the old code keeps its RANDOM category UUIDs, so the fixed uuidv5 ids in the static
array would NOT match existing rows — resolving from the DB is the only correct source on both
fresh and already-seeded databases. (This supersedes the earlier "build the map from the static
array" idea, which the Round-1 review caught as an FK-violation regression on upgraded DBs.) The
old concurrent-create race handling is still eliminated — the fixed-UUID inserts are idempotent
via `ignoreDuplicates`.

### D3 — Validator: early-return becomes a throw (BR-REPORT: system-report-required)

**File:** `backend/src/@aurora/modules/report-engine/report-cube.validator.ts:47-50`.

Before (early-return — "0 declared = fine, use the minimal default"):

```ts
function validateSystemReports(cube: ReportCube): void {
  if (!cube.systemReports || cube.systemReports.length === 0) {
    return;
  }
```

After (throw at registration, mirroring the `tenantColumns`-missing style at lines 22-27):

```ts
function validateSystemReports(cube: ReportCube): void {
  if (!cube.systemReports || cube.systemReports.length === 0) {
    throw new Error(
      `[ReportEngine] Cube "${cube.key}" does not declare any systemReports. ` +
        `Every registered cube MUST declare at least one curated system report so it stays ` +
        `discoverable in the catalog (BR-REPORT: system-report-required). ` +
        `Add a systemReports: [{ name, selection: { dimensions, measures } }] entry to the cube definition.`,
    );
  }
```

The rest of `validateSystemReports` (duplicate-name guard, per-instance
`validateReportSelection` + `checkCardinality`) is unchanged; the throw only replaces the
permissive branch. This is the enforcement point for the new **BR-REPORT** rule ("todo cubo DEBE
declarar ≥1 systemReport"). **HR-PORTS-001** COMPLY — file stays in `@aurora` with no `@app`/`@api`
import.

### D4 — Type: `systemReports` becomes required

**File:** `backend/src/@aurora/modules/report-engine/report-cube.types.ts:303`.

`systemReports?: CubeSystemReport[]` → `systemReports: CubeSystemReport[]` (drop `?`). Update the
field JSDoc (lines 292-302) to state it is required and remove the "When absent or empty, the
seeder falls back to the minimal auto-generated instance" sentence; likewise soften the
`displayName`/`category`/`description` doc references to `ReportingSystemReportsSeeder` /
"Auto-seeded" (lines 220-236) since the minimal fallback no longer exists.

**Downstream compile implications.**

- The deleted seeder read the field as optional (`cube.systemReports && cube.systemReports.length > 0`
  at seed lines 221, 401). Because that file is DELETED, no break there.
- The new loader reads it as required (no `&&` guard needed).
- Making it required means any `ReportCube` literal omitting `systemReports` fails `tsc`. Only
  `accounts-by-role.cube.ts` exists and D6 migrates it, so the build stays green. This compile-time
  gate is a deliberate second backstop behind the D3 runtime throw.

### D5 — Orphan reconciliation preserved verbatim in the loader (favorites-first ordering survives)

The loader reproduces `deleteOrphanSystemReports` (`reporting-system-reports.seed.ts:351-397`)
unchanged in intent:

1. Build `expectedNamesByKey` from each registered cube's `systemReports` names
   (`expectedSystemReportNames`, seed lines 399-405) — now WITHOUT the minimal-name fallback
   branch (line 404 `return new Set([this.minimalInstanceName(cube)])` is deleted; it becomes
   always `new Set(cube.systemReports.map(sr => sr.name))`).
2. Fetch all `isSystem: true` rows; a row is deleted if its `definitionKey` is unregistered
   (unconditional orphan) OR the cube converged this boot and the row's `name` is not expected
   (seed lines 363-369). The `convergedCubeKeys` gate (seed lines 115-124) survives so a transient
   seeding failure never wipes a cube's reports.
3. **The favorites-first ordering is load-bearing and MUST survive** (seed lines 375-386): for
   each row, `deleteFavoriteService.main({ where: { reportId: row.id } })` runs BEFORE
   `deleteReportService.main(...)`, because the favorites pivot FK is `constraints: false` (no DB
   cascade, per seed header lines 20-21). A dedicated TDD test asserts this call order (D8).

`buildMinimalSelection` (seed lines 250-258), `minimalInstanceName` (242-244), and the
`systemReports`-empty branch of `seedCubeSystemReports` (234-238) are dead once ≥1 is required and
are dropped.

### D6 — Migrate `accounts-by-role.cube.ts` to declare its current instance explicitly

**File:** `backend/src/@app/reporting/report/infrastructure/cubes/accounts-by-role.cube.ts`.

Add, after `requiredPermissions` (line 46) or at the end of the object:

```ts
systemReports: [
  {
    name: 'Cuentas por rol',
    selection: { dimensions: ['role'], measures: ['total_accounts'] },
  },
],
```

**Why this exact literal reproduces today's DB row (no orphan reset).** With no `systemReports`
today, the seeder fabricates the minimal instance: `name = cube.displayName ?? '${cube.key} (system)'`
= `'Cuentas por rol'` (displayName at line 36), and `selection = { dimensions: [dimensions[0].key], measures: [measures[0].key] }`
= `{ dimensions: ['role'], measures: ['total_accounts'] }` (cube lines 54, 69). The find-or-create
key is `{ definitionKey, name, isSystem }`, so keeping `name: 'Cuentas por rol'` matches the existing
row — nothing is deleted/recreated. `description` is omitted, so the loader falls back to
`cube.description` (`defaultDescription`, seed lines 246-248) = the same text already stored.
**Renaming the instance would delete the old row AND its favorites** — do not rename during this
migration.

### D7 — `catalyst-report-creator` skill update

Emit a declarative default `systemReport` (first dimension + first measure) at authoring time, and
purge every trace of the runtime minimal default. Paths/sections:

- `.claude/skills/catalyst-report-creator/SKILL.md`:
  - "The system in 60 seconds" (lines 40-46): `systemReports` is REQUIRED (≥1); drop "or the
    minimal auto-generated instance"; the seed is now the consolidated `reporting.seeder.ts` (via
    `ReportingSystemReportLoaderService`), not `reporting-system-reports.seed.ts`.
  - Boot-validation note (lines 47-51): add that a cube with zero `systemReports` now FAILS boot,
    like a missing `tenantColumns` entry.
  - L1 triage row (line 74): remove "or the cube's minimal default".
  - Path B checklist (lines 159-172): change "New category → add to `CATEGORY_PALETTE` in
    `reporting-system-reports.seed.ts`" to "add to the `reportCategories` array in
    `@app/reporting/reporting.seed.ts`"; make "Declare the requested instance in `systemReports`"
    mandatory and instruct emitting the default `{ name, selection: { dimensions: [firstDim], measures: [firstMeasure] } }`
    for a brand-new cube (the same useful default as before, now visible in the file at authoring
    time).
  - Gotchas table (lines 191-201): add a row "`systemReports` missing/empty → App does not boot
    (by design)".
  - Resources (lines 204-211): update — validator now throws on empty; seed file is
    `@app/reporting/reporting.seed.ts` (categories) + the loader service; remove the deleted
    `reporting-system-reports.seed.ts` line.
- `.claude/skills/catalyst-report-creator/references/cube-authoring.md`: same three edits —
  `CATEGORY_PALETTE`→`reportCategories` relocation, mandatory-declaration language, and removal of
  any minimal-default mention.

This is Framework-mode work (**HR-MODES-001** COMPLY, informational): the skill teaches the
declarative pattern for future authors. After editing skills, run the
`catalyst-update-skill-registry` sync per the project rule (registry regeneration).

### D8 — Test strategy and runner

Runner: `pnpm --filter aurora-back test` (backend workspace = `aurora-back`), scoped to touched
files.

**TDD failing-test-first (hand-written logic — mandatory, Complex tier):**

1. `report-cube.validator.spec.ts` (co-located, `@aurora/modules/report-engine/`): add a RED test
   that a cube with `systemReports: []` / omitted throws the D3 message, and that a cube with ≥1
   valid instance passes — then flip return→throw (D3). Scope:
   `pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/report-cube.validator`.
2. `reporting-system-report-loader.service.spec.ts` (co-located, `@app/reporting/shared/services/`):
   RED tests, mocking the injected services (`catalyst-cross-bounded-context-ports` "Testing" and
   `catalyst-backend-testing` patterns), for: derive-and-upsert per declared instance (idempotent
   find-or-create by `{definitionKey,name,isSystem}`); orphan deletion of an unregistered
   `definitionKey`; name-based deletion gated on convergence; and — the load-bearing invariant —
   **favorites deleted BEFORE the report row** (assert call order). Then implement the loader.
3. `reporting-seed-report-categories.service.spec.ts` (co-located): RED test asserting `seedAll`
   forwards to `repository.insert(items, { insertOptions: { updateOnDuplicate, conflictAttributes } })`
   with the expected options; then implement.

**Exempt from TDD:**

- `report-cube.types.ts` — type-only, no runtime logic.
- `accounts-by-role.cube.ts` — data literal (D6); its validity is asserted at boot by the validator.
- `@app/reporting/reporting.seed.ts` `reportCategories` array and the fenced orchestration lines in
  `@api/reporting/reporting.seeder.ts` — `@aurora-catalyst-generated` files; per the tasks rule,
  CLI-generated code is tested at the `.eta` template level (Framework mode), not over the
  regenerable output. The loader/category-service they invoke carry the real coverage.
- Skill/doc edits (D7).

**Verification gate:** `judgment-day` (blind dual review in fresh context) before archive, per the
Complex tier. Security-review does NOT run — the security surface (auth/authz, secrets, public
endpoints, uploads, raw SQL) is untouched; seeding uses domain services and a Sequelize bulk insert.

## Alternatives considered

- **D1 inline in the generated seeder (region-fenced).** Rejected: puts a favorites-first-delete
  invariant + orphan algorithm into a regenerable file that TDD would then have to skip, and turns
  every future regen into a large `.origin` merge.
- **D2 via CLI `createBatch`.** Rejected: cleanest schema-first path but emits a public
  `createReportCategories` mutation/route — out of the proposal's declared GraphQL scope.
- **D2 via a cross-BC bridge/port** mirroring `IIamPermissionSeeder`. Rejected: bridges are for
  cross-BC only; `report-category` is reporting-internal, so a bridge would be misapplied
  infrastructure (`catalyst-cross-bounded-context-ports` "When NOT to apply").
- **D2 by mutating the generated single-item create service.** Rejected: hand-written logic inside
  a generated file (same anti-pattern as D1-inline).
- **Loader keeps the find-by-name category round-trip.** Rejected in favor of fixed-UUID static
  categories + an in-memory `name → id` map (D2), which removes the concurrent-create race handling
  the old seeder needed.

## Risks

- **Boot fails loudly if any cube omits `systemReports`.** Intended (D3/D4), but a future
  hand-written cube that forgets the declaration will not start the app. Mitigated by the skill
  update (D7) emitting the default and by the compile-time requirement (D4).
- **Orphan-delete ordering regression.** If the loader refactor accidentally reorders
  favorite-vs-report deletion, favorites become dangling rows (FK `constraints: false`, no cascade).
  Mitigated by the explicit call-order assertion in D8.2.
- **Insert-only preserves operator color edits** (ownership choice confirmed with the user).
  Seeding never overwrites an existing category, matching today's find-or-create behavior. Trade-off
  to note for reviewers: a category REMOVED from the palette is left in the DB (not deleted) —
  categories have no orphan reconciliation, unlike system reports; and re-seeding never repairs a
  drifted color. Both are acceptable because categories are operator-owned.
- **DI cycle risk** wiring concrete reporting services into the `@app` loader (memory "Barrel cycle
  metatype crash"). Mitigated by the string-token fallback noted in D1.
- **`.origin` on regen** of `reporting.seeder.ts` / `reporting.module.ts` / `reporting.seed.ts`. The
  fenced edits are small and stable (import + provider + a call), so conflicts are rare and mergeable
  per `catalyst-cli`.

## Open questions

None blocking. The `reportCategories` UUIDs should be generated deterministically (uuidv5 from the
category name, consistent with the existing `boundedContexts`/`permissions` ids) at implementation
time — a mechanical choice, not a design decision.
