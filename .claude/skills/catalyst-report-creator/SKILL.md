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
  infrastructure/cubes/. Does NOT apply to dashboard widgets (use the frontend
  catalyst-widget-creator) nor to UI work on the reporting admin CRUD screens.
license: MIT
metadata:
  author: aurora
  version: '1.0'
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
  joins, allowed dimensions, allowed measures, tenant columns, required permissions. It is
  code, reviewed by PR — never a DB row. Each BC keeps its cubes in
  `backend/src/@app/<bc>/<module>/infrastructure/cubes/*.cube.ts` and registers them via
  `ReportEngineModule.forFeature([...])` in its generated `@api` module (inside the
  "MANUALLY MAINTAINED" section of the header — edit it directly, `.origin` reconciles).
- An **instance** (`ReportingReport` row) is a concrete selection over a cube's whitelist:
  `definitionKey` (the cube key, no physical FK) + `selection` jsonb (`dimensions`,
  `measures`, `filters?`, `sort?`). **System instances are declared on the cube itself**
  (`systemReports: CubeSystemReport[]`, **REQUIRED, ≥1 entry**) and seeded idempotently at
  boot by `ReportingSystemReportLoaderService`, invoked from the generated
  `@api/reporting/reporting.seeder.ts`. Ad-hoc user instances created through the admin
  CRUD exist but are out of this skill's scope.

Engine guarantees you rely on (do not re-implement them): tenant scoping of every cube
table (BR-REPORT-001), selection validation against the whitelist, join-cardinality guard
for unsafe aggregations. Declared `systemReports` are validated at **boot** by
`validateCubeRegistration` — an invalid selection, a missing `tenantColumns` entry, OR a
cube declaring **zero** `systemReports` (BR-REPORT: system-report-required) prevents the
app from starting. There is no runtime fallback: unlike the old auto-generated minimal
instance, a cube with no declared `systemReports` fails registration instead of falling
back to a fabricated default — fail at registration, not at runtime.

## Step 0 — Inventory (always, before answering anything)

Never triage from memory. List what exists right now:

```bash
# All cube definitions (key, dimensions, measures, systemReports)
rg -l "ReportCube" backend/src/@app --glob '*.cube.ts'

# Where each cube is registered
rg -n "ReportEngineModule.forFeature" backend/src/@api

# Declared curated instances
rg -n "systemReports" backend/src/@app --glob '*.cube.ts'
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
2. **Dimensions and measures** — exact groupings and aggregations.
3. **Filters** — knowing today's limit: a measure filter compiles to `HAVING >= value`
   only; no other operator exists yet.
4. **Category** — existing one, or new (a new one needs a color in `CATEGORY_PALETTE`,
   see the seed).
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
        filters: [{ id: 'is_active', value: true }],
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

- [ ] Key `<bc>.<context>.<name>`; file `backend/src/@app/<bc>/<module>/infrastructure/cubes/<name>.cube.ts`
- [ ] `tenantColumns` entry for **every** alias (fact table + every join), transitive for
      pivots/lookups without their own tenant column
- [ ] Every join declares `cardinality` (`one`/`many`) with a comment justifying it
- [ ] `requiredPermissions` uses only permissions already seeded by the owning BCs
- [ ] `display` values are serializable only — never functions
- [ ] New category → add to the `reportCategories` array in `@app/reporting/reporting.seed.ts`
- [ ] Register in `ReportEngineModule.forFeature([...])` of the BC's `@api` module
- [ ] **MANDATORY**: declare `systemReports: [...]` with ≥1 entry — a cube with zero
      declared instances fails boot (BR-REPORT: system-report-required). For a brand-new
      cube with no explicit instance requested yet, emit the same useful default as
      before, now visible in the file at authoring time:
      `{ name: '<Display name>', selection: { dimensions: [<firstDimensionKey>], measures: [<firstMeasureKey>] } }`

## Verification

```bash
# Engine + reporting test suites (must stay green)
pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/ src/@app/reporting/

# Boot smoke: registration validates cubes and systemReports fail-fast,
# then the seeder logs [SystemReportLoad] lines for each created instance
pnpm --filter aurora-back start:dev
```

A cube that boots is a cube whose tenant scoping and selections are structurally valid.
Then execute the report from the catalog UI (`/reporting`) or the `executeReport` mutation
to smoke the actual SQL.

## Gotchas (the ones that bite)

| Gotcha | Consequence |
| ------ | ----------- |
| `tenantColumns` missing for one alias | App does not boot (by design) |
| `systemReports` missing or empty | App does not boot (by design) — BR-REPORT: system-report-required |
| Pivot/lookup tables without own tenant column | Point them transitively to the fact table's column (see reference) |
| `many` join + `SUM`/`AVG` from the "one" side | Rejected by the cardinality guard; with 2+ `many` joins even the `many` side becomes unsafe |
| Custom permission in `requiredPermissions` | Never auto-seeded → everyone gets 403; reuse `<bc>.<aggregate>.get` |
| Measure filter | Compiles to `HAVING >= value` only — no other operator today |
| `resultMode: 'client'` over the row cap | `tooLarge` sentinel, NO partial data; the UI asks the user to narrow |
| Functions inside `display` | Forbidden — `cellRenderer` is a string key resolved by the frontend registry |
| `timeGrains` | Typed but with no productive example yet; treat as unproven before relying on it |
| Catalog row visibility (`Report.tenantId`) | Hand-rolled in `get-reporting-catalog` handler — separate from the engine's per-table tenant scoping; do not conflate them |

## Resources

- **Cube authoring walkthrough**: `references/cube-authoring.md`
- Canonical example cube: `backend/src/@app/reporting/report/infrastructure/cubes/accounts-by-role.cube.ts`
- Engine types (single source of truth for shapes): `backend/src/@aurora/modules/report-engine/report-cube.types.ts`
- Boot validation (throws on empty `systemReports`): `backend/src/@aurora/modules/report-engine/report-cube.validator.ts`
- Category palette (data): `reportCategories` array in `backend/src/@app/reporting/reporting.seed.ts`
- System-report loader (seeding + orphan reconciliation): `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.ts`, invoked from `backend/src/@api/reporting/reporting.seeder.ts`
- Business rules: `cliter/reporting/business-rules/report.md` (BR-REPORT-001/002/003…)
- BC architecture and operator notes: `cliter/reporting/CONTEXT.md`
