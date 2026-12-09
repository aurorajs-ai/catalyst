# Bounded Context: `reporting`

## Purpose

The `reporting` BC provides the report catalog — a registry of named analytical queries
(`ReportCube` definitions) that users can browse, favorite, and execute.

It consumes the report-engine framework primitive (`backend/src/@aurora/modules/report-engine`)
and adds three operations to the `report` module, each exposed over GraphQL and REST
(`additionalApis` in `report.module.yaml`): `executeReport`, the catalog listing and
`toggleReportFavorite`.

`executeReport` runs **by report instance** (BR-REPORT-007): the input carries a `reportId` plus
runtime-only `filters`/`sort`/`pagination`. The handler loads the stored `ReportingReport` row,
checks it with `reportingIsReportVisible` (the same function the catalog uses) and forwards the
row's own `definitionKey` + `selection` to the engine, which merges them with the runtime params
(BR-REPORT-008).

---

## Modules

| Module            | Aggregate                      | Purpose                                              |
| ----------------- | ------------------------------ | ---------------------------------------------------- |
| `report`          | `ReportingReport`              | Report metadata (name, categoryId FK, selection jsonb, visibility, system flag) |
| `report-category` | `ReportingReportCategory`      | Catalog categories: name (unique) + hex color for icon tint and catalog grouping |
| `report-favorite` | `ReportingReportFavorite`      | Per-account M2M pivot: account ↔ favorited report    |

### `report.categoryId` — FK to `report_category`

The `category` varchar field was replaced by a `categoryId` column (`type: id`,
`nullable: false`, `index: index`). The relationship block:

```yaml
relationship:
  type: many-to-one
  field: category
  relationshipName: reports
  aggregateName: ReportingReportCategory
  modulePath: reporting/report-category
  key: id
  avoidConstraint: true
```

The **child** (`report`) declares the reference; the **parent** (`report_category`) declares only
the inverse navigation property `reports` (no FK on the parent side — Aurora convention).
`avoidConstraint: true` means the database holds only an index on `category_id`, no FK constraint
(`backend/src/database/migrations/drizzle/20260705093120_baseline/migration.sql`).

### Frontend screens

- `/reporting` (`report-catalog`): catalog plus the embedded report viewer; `report-viewer` and
  `widgets/` (the dashboard report widgets) have no route of their own.
- `/reporting/report-category`: category CRUD, reachable from the navigation tree.
- `/reporting/report`: report CRUD route registered in `reporting.routes.ts`, with no
  navigation item (`reporting.navigation.ts`).
- `report-favorite` has no screen; the catalog star calls `toggleReportFavorite`.

---

## Business Rules

The laws of this BC live in the catalog: `blueprint/reporting/business-rules/`

---

## Read-Only Database Pool — Environment Variables

The report engine executes all queries through a **dedicated read-only `pg` pool** (raw SQL,
not Sequelize/Drizzle) wired via the `REPORT_DB_POOL` DI token. Credentials are injected at
boot via environment variables.

**OPERATOR ACTION (Production)**: Add these to the SOPS-encrypted environment secrets
(same mechanism as `DATABASE_PASSWORD`). `REPORTS_DATABASE_USER` must be a dedicated read-only
role; `ReportPreflightService` checks it at boot (see below).

| Variable              | Required in prod | Default (dev fallback)         | Description                                                         |
| --------------------- | :--------------: | ------------------------------ | ------------------------------------------------------------------- |
| `REPORTS_DATABASE_USER`     | YES              | `DATABASE_USER` → `'postgres'` | PostgreSQL role name of the dedicated read-only role (no INSERT/UPDATE/DELETE). |
| `REPORTS_DATABASE_PASSWORD` | with the user    | `DATABASE_PASSWORD` → `''`     | Password for `REPORTS_DATABASE_USER`. Manage via SOPS. Only the user is checked at boot (`report-db-pool.provider.ts`). |
| `REPORTS_DATABASE_HOST`     | NO               | `DATABASE_HOST` → `'localhost'` | Database host. Defaults to the main DB host.                        |
| `REPORTS_DATABASE_SCHEMA` | NO           | `DATABASE_SCHEMA` → `'aurora'` | Database name (parallel to `DATABASE_SCHEMA`). Defaults to the main DB name. |
| `REPORTS_DATABASE_PORT`     | NO               | `DATABASE_PORT` → `5432`       | Database port.                                                      |
| `REPORT_CLIENT_ROW_CAP` | NO             | `50000`                        | Hard row cap for client-mode reports.                               |

### Creating the read-only PostgreSQL role (one-time DBA action)

```sql
-- Create the role
CREATE ROLE reports_ro WITH LOGIN PASSWORD '<strong-password>';

-- Grant CONNECT + SELECT on the target database
GRANT CONNECT ON DATABASE aurora TO reports_ro;
GRANT USAGE ON SCHEMA public TO reports_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO reports_ro;

-- Ensure future tables are also covered
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO reports_ro;

-- Explicitly deny write operations (belt-and-suspenders)
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM reports_ro;
```

The `ReportPreflightService` (`OnModuleInit`, `report-preflight.service.ts`) runs two steps at boot:
1. Connectivity: `SELECT current_user` on the report pool.
2. Effective privileges, only when `REPORTS_DATABASE_USER` is set: `has_table_privilege` for
   INSERT, UPDATE and DELETE over every user table (direct grants, inherited roles and `PUBLIC`).
   There is no `INSERT` probe.

Without `REPORTS_DATABASE_USER`, development falls back to the main credentials, logs a warning
and skips step 2.

---

## Cross-BC SQL Joins (D1-bis)

The design explicitly permits SQL-level cross-BC joins inside a `ReportCube` definition
(read-only, declared in `joins[]`). This is a documented relaxation of `HR-BRIDGES-002`:
reading another BC's data is a behavioral dependency under that rule, and a cube join is not one of
its named exceptions (E1/E2).

`tenantColumns` is declared per table alias, only for the tables that carry their own tenant
column in their owning bounded context (BR-REPORT-005). A pivot, a lookup, or a table of a BC
declaring `hasTenant: false` gets no entry.

---

## Single cube registry, per-BC contributions (D13)

There is ONE `ReportRegistry` in the whole application, owned by
`ReportEngineModule.forRoot()`, imported EXACTLY ONCE — by
`backend/src/@api/reporting/reporting.module.ts`. It owns the registry, `ExecuteReportService`,
the read-only pool and its boot preflight.

Any bounded context contributes its own cubes with `ReportEngineModule.forFeature([...])` in
its OWN generated `@api` module — there is no import relationship between a `forFeature`
module and `reporting`'s `forRoot()` module. At boot, `ReportRegistry.onModuleInit` collects
every contribution across the whole application graph via `DiscoveryService` (same discovery
mechanism as `@aurora/modules/handler-registry/keyed-handler-registry.ts`, not NestJS provider
visibility through imports). Cube keys are unique across the application (BR-REPORT-010). No module is
`@Global()` for this — only `BridgesModule` is global by project convention.

## Cube location (D14)

A cube lives at `backend/src/@app/<bc>/shared/cubes/<name>.cube.ts`, in the bounded context
that owns the cube's FACT table — even when the cube's `key` names a different domain
context (the `reporting.` prefix in every cube key is a fixed namespace, not a file-location
claim). The owning BC registers it with `ReportEngineModule.forFeature([...])` in its own `@api`
module — NOT anywhere under `@app/reporting/`. Full walkthrough: skill
`catalyst-report-creator`.

## Orphan report cleanup at boot (D12)

At every boot, `ReportingSystemReportLoaderService` removes orphan report rows together with their
favorites (BR-REPORT-009). Forgetting the `forFeature` step above has a direct consequence: the
cube file compiles and sits on disk, but its rows are treated as orphans at the very next boot. The
catalog listing applies no separate cube-registration filter — an orphan row cannot survive to be
listed.

## No execution cache on shared rows (D2)

The execution-cache write (`lastRunAt`/`lastRowCount`) is skipped for shared rows (BR-REPORT-011);
the catalog therefore shows no row count or update time for them.

---

## System report seeding

The schema is managed by Drizzle migrations (`backend/src/database/migrations/drizzle`).

`ReportingSystemReportLoaderService` (`@app/reporting/shared/services/`, invoked from the
generated `ReportingSeeder` in `@api/reporting/reporting.seeder.ts`) converges the `systemReports`
declared by each registered cube at boot. The seeder first inserts the default categories
(`reportCategories` in `reporting.seed.ts`, through `ReportingSeedReportCategoriesService`, with
`conflictTarget: ['name']`); the
loader then resolves each `categoryId` by category NAME from the rows in the database (never from
the static array, whose ids may differ in an already-seeded database). A cube's `category` that
matches no row falls back to `System`; if `System` is missing too, that report is skipped with a
warning.

---

## Technical Notes

- `report-category.color` is `varchar(8)` with a `color-picker` widget. core-back's varchar type
  handler ignores `rules.pattern`, so the `#rrggbb` format is not enforced by `FieldSchema`; it is
  checked in the write handlers by `reportingAssertValidColor()`
  (`@app/reporting/report-category/shared/functions/`), which BR-REPORT-CATEGORY-001 cites.
- `report-category.name` uniqueness comes from `index: unique` in `report-category.module.yaml`
  (BR-REPORT-CATEGORY-002).
- The catalog handler returns `ReportingCatalogReport`, a read model distinct from `ReportingReport`
  (it adds `resultMode` and `filterDescriptors` derived from the cube, and `favorites` carries only
  `{ id }` of the current account).

---

## Open Questions

- RLS Phase 2: add row-level security policies (`ENABLE ROW LEVEL SECURITY` + `app.accessible_tenants`)
  as an additive layer without rewriting the engine (design D4 migration plan).
- `updateFrequency` is a free-text label (`varchar(64)`), not an enum; the seeded system reports use
  `on-demand`. Whether product wants a closed vocabulary is undecided.
- Whether to retire `CATEGORY_COLORS` (frontend hardcoded map, fallback in
  `report-catalog-logic.ts`) now that every report carries a `categoryId`.
