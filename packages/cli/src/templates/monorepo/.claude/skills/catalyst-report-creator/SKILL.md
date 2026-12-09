---
name: catalyst-report-creator
description: >
  Turns a natural-language reporting need ("quiero un reporte de X, agrupado por Y, con la
  media de Z") into the MINIMAL reporting artifact via a four-level triage: warn that an
  equivalent report already exists, declare a new curated system-report instance on an
  existing cube, extend an existing cube, or author a new cube + instance. Drives a
  gap-closing interview with the user BEFORE writing any code. Trigger: ANY request for a
  report, informe, listado agregado, KPI table, "cuántos X por Y", "media/suma/total de X
  agrupado por Y" — EVEN IF the words "cubo", "cube" or "reporte" never appear. Also fires
  on mentions of ReportCube, definitionKey, selection, systemReports,
  ReportEngineModule.forFeature, report seed, or files under report-engine/ or
  shared/cubes/. Does NOT apply to dashboard widgets (use the frontend
  catalyst-widget-creator) nor to UI work on the reporting admin CRUD screens.
license: MIT
metadata:
  author: aurora
  version: '2.0'
  triggers:
    - reporte
    - informe
    - ReportCube
    - definitionKey
    - systemReports
    - ReportEngineModule
    - report seed
    - cubo de reporte
    - listado agregado
---

## When to Use

- The user states a reporting need in business language and expects you to figure out what
  to build (or whether anything needs building at all).
- You are about to create or modify a `*.cube.ts` file, a `systemReports` declaration, or a
  `ReportEngineModule.forFeature` registration.
- You need to judge whether an existing cube covers a requested report.

## The system in 60 seconds

The reporting engine (`backend/src/@aurora/modules/report-engine/`, hand-written, generic)
executes reports from two artifacts:

- A **cube** (`ReportCube`) is a compile-time whitelist written in TypeScript: fact table,
  joins, allowed dimensions, allowed measures (`aggregate` or `ratio`, see below), optional
  declared filters, tenant columns, required permissions. It is code, reviewed by PR — never
  a DB row. A cube lives at `backend/src/@app/<bc>/shared/cubes/<name>.cube.ts`, in the BC
  that owns the cube's FACT table — even when the cube also reads tables from a single other
  module of that same BC (design D14). It is registered via
  `ReportEngineModule.forFeature([...])` in THAT BC's own generated `@api` module (inside the
  "MANUALLY MAINTAINED" section of the header — edit it directly, `.origin` reconciles).
  `ReportEngineModule.forRoot()` is imported ONCE, by `@api/reporting/reporting.module.ts` —
  it owns the single registry, execution service, read-only pool and preflight; it does NOT
  need to import any other BC's module (design D13). At boot, the registry collects every
  BC's `forFeature` contribution by discovery (`DiscoveryService`, no import relationship
  required between a contributing module and reporting's). **A cube that no module
  contributes with `forFeature` is simply not registered** — and every report row of an
  unregistered `definitionKey` is deleted as an orphan at the very next boot (D12), so
  forgetting to register a cube silently loses its reports, not just makes them
  unreachable.
- An **instance** (`ReportingReport` row) is a concrete selection over a cube's whitelist:
  `definitionKey` (the cube key, no physical FK) + `selection` jsonb (`dimensions`,
  `measures`, `filters?`, `sort?`). **System instances are declared on the cube itself**
  (`systemReports: CubeSystemReport[]`, **REQUIRED, ≥1 entry**) and seeded idempotently at
  boot by `ReportingSystemReportLoaderService`, invoked from the generated
  `@api/reporting/reporting.seeder.ts`. Ad-hoc user instances created through the admin
  CRUD exist but are out of this skill's scope.
- **Execution is by instance, not by cube**: the `executeReport` GraphQL/REST input carries
  a `reportId` (the stored row's id) plus runtime-only `filters`/`sort`/`pagination` — never
  a client-supplied `definitionKey` or `selection`. The handler loads the row, applies the
  same row-visibility rule the catalog listing enforces (tenant scope + `isSystem`/owner —
  `reportingIsReportVisible`), and forwards the row's OWN `definitionKey` + `selection` to
  the engine, which merges them with the runtime params (a runtime filter replaces the
  stored one with the same id; a non-empty runtime sort replaces the stored sort). A missing
  id and a row the caller cannot see produce the identical not-found error — execution never
  reveals a report outside the caller's catalog.

Engine guarantees you rely on (do not re-implement them): tenant scoping per DECLARED tenant
column (an alias with no entry gets no predicate — see the tenant rule below), selection
validation against the whitelist (including filter operator/value checks via the operator
registry), join-cardinality guard for unsafe aggregations (ratio measures included, via
their base measures). Declared `systemReports` are validated at **boot** by
`validateCubeRegistration` — an invalid selection, a duplicate key across
dimensions/measures/filters, a ratio referencing an unknown or non-aggregate measure, a
declared filter whose operator/widget mismatch, OR a cube declaring **zero**
`systemReports` (BR-REPORT: system-report-required) prevents the app from starting. There
is no runtime fallback: a cube with no declared `systemReports` fails registration instead
of falling back to a fabricated default — fail at registration, not at runtime.

## Step 0 — Inventory (always, before answering anything)

Never triage from memory. List what exists right now:

```bash
# All cube definitions (key, dimensions, measures, systemReports) — canonical location
rg -l "ReportCube" backend/src/@app/*/shared/cubes --glob '*.cube.ts'

# Where each cube is registered — one forFeature per contributing BC, forRoot once (reporting)
rg -n "ReportEngineModule.forFeature|ReportEngineModule.forRoot" backend/src/@api

# Declared curated instances
rg -n "systemReports" backend/src/@app/*/shared/cubes --glob '*.cube.ts'
```

Read every cube file the search returns — the inventory is small and each file is short.

## Step 1 — Triage cascade (stop at the FIRST level that applies)

| Level | Question | Action |
| ----- | -------- | ------ |
| **L1** | Does an existing instance (a declared `systemReports` entry) already answer this need? | Tell the user it already exists, name it, and create nothing unless they insist. |
| **L2** | Does an existing cube's whitelist cover every dimension, measure and filter the need requires? | Create **only an instance**: declare it in that cube's `systemReports` (Path A). |
| **L3** | Is there a cube over the same context that ALMOST covers it? | Decide **extend vs new cube** with the criterion below; then Path A or B. |
| **L4** | No related cube exists. | Author a **new cube + its instance** (Path B). |

**L3 criterion — extend vs new cube.** Extend when the need shares the cube's **fact table
and grain** (the thing one row represents) and only lacks dimensions or measures: that is
an additive change and cannot break existing instances. Author a new cube when the fact
table or the grain changes, or when the need requires a new join that would alter the
cardinality safety of what is already published (a new `many` join can turn an existing
`SUM`/`AVG` measure unsafe — see `references/cube-authoring.md`).

Always tell the user which level you landed on and why, before touching code.

## Step 2 — Interview (close the gaps before writing code)

Translate the business phrasing into engine terms first:

| The user says | Engine term |
| ------------- | ----------- |
| "agrupado por X", "por cada X", "desglosado por X" | dimension |
| "la media / suma / total / máximo / cuántos" | measure + `AVG` / `SUM` / `COUNT` / `MAX` |
| "que solo muestre…", "filtrado por…" | filter |
| "ordenado por…" | sort |

Then ask about every gap you cannot resolve from the code — **one question at a time, each
with a proposed default** so the user can just confirm. Mandatory gaps when the info is
missing:

1. **Fact table / entity** — which BC owns the data; what does one row represent (grain)?
2. **Dimensions and measures** — exact groupings and aggregations. A ratio (e.g. "kg per
   hour") is a `kind: 'ratio'` measure over two existing `aggregate` measures — see
   "Measure kinds" below; it is NOT a third dimension.
3. **Filters** — the registry has exactly three operators today: `eq` on a dimension,
   `gte` on a measure, `within` (a half-open date/instant range) on a declared filter
   with widget `dateRange`. A need that maps to one of these needs no new engine code; a
   genuinely new comparison (e.g. `lte`, `in`) is a new registry entry — see "Operator
   registry" below, and treat it as a deliberate extension, not a default.
4. **Category** — existing one, or new (a new one needs an entry, with its color, in
   the `reportCategories` array of `@app/reporting/reporting.seed.ts`).
5. **Result mode** — `client` (all rows up to `REPORT_CLIENT_ROW_CAP`, default 50 000;
   over the cap returns a `tooLarge` sentinel with NO partial data) vs `server`
   (paginated). Default: `client` for small/medium aggregated outputs.
6. **Permissions** — which already-seeded permissions gate the cube
   (`<bc>.<aggregate>.get` of the BCs whose tables it reads). Note there is no
   per-instance visibility to ask about: seeded system instances are always public
   (`isSystem` rows ignore the visibility field by domain design) — access is
   controlled only by the cube's `requiredPermissions`.

**Golden rule: never invent a tenant column, a join cardinality, or a permission.** Each
one is a data-security decision. If you cannot verify it by reading the owning BC's models
and seeds, ask the user. A wrong guess here does not fail a test — it leaks data across
tenants.

## Path A — instance on an existing cube

Declare it on the cube; the seed does the rest (create on next boot, idempotent by
`definitionKey + name`, orphan cleanup on rename/removal):

```ts
export const accountsByRoleCube: ReportCube = {
  key: 'reporting.iam.accounts-by-role',
  // ...existing whitelist...
  systemReports: [
    {
      name: 'Cuentas activas por rol',
      description: 'Distribución de cuentas activas en cada rol.',
      selection: {
        dimensions: ['role'],
        measures: ['total_accounts'],
        // Filter shape is { id, operator, value } — value is a flat object whose
        // fields depend on the operator (see "Operator registry" below).
        filters: [{ id: 'is_active', operator: 'eq', value: { boolean: true } }],
        sort: [{ id: 'total_accounts', desc: true }],
      },
    },
  ],
};
```

Rules the boot validator enforces (check them yourself first — failing at boot is the
backstop, not the plan):

- Every id in `dimensions`, `measures`, `filters` and `sort` must exist in the cube's
  whitelist.
- Measures in the selection must pass the cardinality guard (no `SUM`/`AVG` from the
  "one" side of a `many` join).
- System rows are **code-owned**: the seed converges the DB to what the cubes declare.
  `systemReports` is REQUIRED (≥1 entry) — a cube declaring zero fails registration at
  boot (BR-REPORT: system-report-required); there is no runtime fallback. Renaming an
  entry deletes the old row (with its favorites) and creates a new one. Treat `name` as
  identity — rename only when you accept that reset.

## Path B — new cube (+ instance)

Read `references/cube-authoring.md` for the full walkthrough (annotated skeleton, tenant
columns, cardinality, permissions, display, registration). Condensed checklist:

- [ ] Key `reporting.<context>.<name>` (fixed `reporting` prefix — see
      `references/cube-authoring.md` §1); file `backend/src/@app/<bc>/shared/cubes/<name>.cube.ts`,
      where `<bc>` is the bounded context that owns the cube's FACT table (D14) — exported
      through `shared/cubes/index.ts` and re-exported from `shared/index.ts` (two-barrel rule)
- [ ] `tenantColumns` entry ONLY for the aliases that carry their OWN tenant column,
      verified in the owning BC's Drizzle schema/YAML — a table with none (a pivot, a
      lookup, or a BC declaring `hasTenant: false`) gets no entry at all (D1)
- [ ] Every join declares `cardinality` (`one`/`many`) with a comment justifying it
- [ ] `requiredPermissions` uses only permissions already seeded by the owning BCs
- [ ] `display` values are serializable only — never functions
- [ ] New category → add to the `reportCategories` array in `@app/reporting/reporting.seed.ts`
- [ ] Register with `ReportEngineModule.forFeature([...])` in the OWNING BC's OWN generated
      `@api` module (a MANUALLY MAINTAINED header block, same pattern as `@api/iam/iam.module.ts`
      for `accounts-by-role`) — NOT in `@api/reporting/reporting.module.ts`, which only imports
      `forRoot()`. Skipping this step is silent: the cube compiles and its file sits on disk, but
      nothing discovers it, and any report row already seeded under its key is deleted as an
      orphan at the next boot (D12/D13)
- [ ] **MANDATORY**: declare `systemReports: [...]` with ≥1 entry — a cube with zero
      declared instances fails boot (BR-REPORT: system-report-required). For a brand-new
      cube with no explicit instance requested yet, emit the same useful default as
      before, now visible in the file at authoring time:
      `{ name: '<Display name>', selection: { dimensions: [<firstDimensionKey>], measures: [<firstMeasureKey>] } }`

## Measure kinds

A measure is either:

- `kind: 'aggregate'` — today's shape: `aggregateFunction` over an `expression` of a
  `tableAlias`. Compiles `FN(expression)`.
- `kind: 'ratio'` — a rate over two `aggregate` measures of the SAME cube, referenced by
  their KEYS (not SQL expressions): `numerator` and `denominator`. Compiles
  `(numerator)::numeric / NULLIF((denominator)::numeric, 0)` — the `::numeric` casts avoid
  Postgres integer/bigint division truncation, and `NULLIF` turns a zero denominator into
  `NULL` instead of an error.

```ts
measures: [
  { kind: 'aggregate', key: 'kilos', expression: 'evt.total_weight / 1000.0', tableAlias: 'evt', aggregateFunction: 'SUM' },
  { kind: 'aggregate', key: 'hours', expression: 'evt.total_duration / 3600.0', tableAlias: 'evt', aggregateFunction: 'SUM' },
  { kind: 'ratio', key: 'kg_per_hour', numerator: 'kilos', denominator: 'hours' },
],
```

A ratio can be selected, filtered, and sorted WITHOUT selecting its base measures — every
place a measure is used (`SELECT`/`HAVING`/`ORDER BY`) renders the SAME compiled
expression. Registration rejects a ratio referencing an unknown key or another ratio (no
nesting). The cardinality guard resolves a ratio through its two bases and rejects the
ratio itself (by its own key) when either base is unsafe through a `many` join.

## Declared filters

A cube MAY declare filters SEPARATE from its dimensions — they narrow rows without adding
a result column or entering `GROUP BY`. Reach for one only when the need is NOT already a
plain `eq` on a dimension or `gte` on a measure (both work on any dimension/measure without
declaring anything):

```ts
filters: [
  {
    key: 'period',
    label: 'Periodo',
    widget: 'dateRange',
    operators: ['within'],
    target: { kind: 'interval', startSql: 'evt.start_at', endSql: 'evt.end_at' },
  },
],
```

The only widget today is `dateRange`, emitting operator `within` — a half-open interval
containment (`start >= from AND end < to`) over TWO SQL expressions (an `interval`
target), not the DSL's `between` (inclusive, one field). The frontend widget converts the
two picked days into instants in the USER'S OWN timezone: `from` = local start of the
"from" day, `to` = local start of the day AFTER the "to" day.

**NULL `end_at` gotcha**: `within` excludes a row whose end expression is NULL (an
in-progress event, say) — `NULL < $to` is never true. If the fact table has in-progress
rows with no end timestamp yet, ask the user explicitly whether they should count as
"still ongoing" (excluded by default) or need a `COALESCE(end_at, now())` in the target's
`endSql` — never assume.

## Operator registry (extension point)

`REPORT_FILTER_OPERATORS` is `Record<ReportFilterOperator, …>` — adding an operator is one
new member in `REPORT_FILTER_OPERATOR` (reusing the Aurora Query DSL literal when the
semantics match) plus one registry entry (`targetKinds`, `assertValue`, `compile` — values
ALWAYS bound, never interpolated).

| Operator | Target kind | Value contract | Compiled predicate |
| --- | --- | --- | --- |
| `eq` | expression | exactly one of `text`/`number`/`boolean` | `(<sql>) = $v` |
| `gte` | expression | `number` only, finite | `(<sql>) >= $v` |
| `within` | interval | `from` + `to`, each an ISO-8601 instant WITH an explicit offset (date-only rejected) | `(<start>) >= $from AND (<end>) < $to` |

## Adding a new filter widget (extension point)

1. One new member in `REPORT_FILTER_WIDGET` (backend) and the mirrored
   `ReportFilterWidget` union (frontend `report-viewer.types.ts`).
2. One entry in `REPORT_FILTER_WIDGET_OPERATOR` mapping the widget to the ONE operator it
   emits (boot validation checks a declared filter using this widget lists that operator).
3. One new `@case` branch in `ReportFilterFormComponent`'s template, emitting
   `{ id, operator, value }` for that widget.

## Verification

```bash
# Engine + reporting test suites (must stay green)
pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/ src/@app/reporting/

# Boot smoke: registration validates cubes and systemReports fail-fast,
# then the seeder logs [SystemReportLoad] lines for each created instance
pnpm --filter aurora-back start:dev
```

A cube that boots has structurally valid key uniqueness, ratio references, declared filters
and `systemReports` selections — but NOT structurally valid tenant scoping: `tenantColumns`
is never checked at boot (Non-Goal), so a wrong or missing tenant predicate boots cleanly.
Verify every table with a tenant column by hand against the owning BC's model; review is the
control, not boot validation. Then execute the report from the catalog UI (`/reporting`) or
the `executeReport` mutation to smoke the actual SQL.

## Gotchas (the ones that bite)

| Gotcha | Consequence |
| ------ | ----------- |
| A key repeated across dimensions/measures/declared filters | App does not boot — every key must be unique within the cube (selection filters/sort resolve an id against their union) |
| `systemReports` missing or empty | App does not boot (by design) — BR-REPORT: system-report-required |
| A `ratio` measure referencing an unknown key or another ratio | App does not boot — numerator/denominator must be existing `aggregate` measures |
| A declared filter whose operator can't target its `target.kind`, or whose widget's operator is missing from `operators` | App does not boot |
| `many` join + `SUM`/`AVG` from the "one" side | Rejected by the cardinality guard; with 2+ `many` joins even the `many` side becomes unsafe; a `ratio` is checked through its two base measures |
| Custom permission in `requiredPermissions` | Never auto-seeded → everyone gets 403; reuse `<bc>.<aggregate>.get` |
| `resultMode: 'client'` over the row cap | `tooLarge` sentinel, NO partial data; the UI asks the user to narrow |
| Functions inside `display` | Forbidden — `cellRenderer` is a string key resolved by the frontend registry |
| A `dateRange` filter over a nullable end column | `NULL < $to` is never true, so an in-progress row (`end_at IS NULL`) never matches `within` — decide per report whether that is the desired behavior |
| Catalog row visibility (`Report.tenantId`, `isSystem`/`accountId`) | Lives in `reportingIsReportVisible` (`@app/reporting/report/shared`), shared by the catalog listing AND execute-by-id — separate from the engine's per-table tenant scoping; do not conflate them |

## Resources

- **Cube authoring walkthrough**: `references/cube-authoring.md`
- Canonical example cube: `backend/src/@app/iam/shared/cubes/accounts-by-role.cube.ts`
  (registered via `ReportEngineModule.forFeature` in `backend/src/@api/iam/iam.module.ts`)
- Engine types (single source of truth for shapes): `backend/src/@aurora/modules/report-engine/report-cube.types.ts`
- Boot validation (throws on empty `systemReports`): `backend/src/@aurora/modules/report-engine/report-cube.validator.ts`
- Category palette (data): `reportCategories` array in `backend/src/@app/reporting/reporting.seed.ts`
- System-report loader (seeding + orphan reconciliation): `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.ts`, invoked from `backend/src/@api/reporting/reporting.seeder.ts`
- Business rules: `blueprint/reporting/business-rules/report.md` (BR-REPORT-001/002/003…)
- BC architecture and operator notes: `blueprint/reporting/CONTEXT.md`
