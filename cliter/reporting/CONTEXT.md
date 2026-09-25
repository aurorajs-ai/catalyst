# Bounded Context: `reporting`

## Purpose

The `reporting` BC provides the report catalog — a registry of named, tenant-scoped
analytical queries (`ReportCube` definitions) that users can browse, favorite, and execute.

It consumes the `@aurora/report-engine` framework primitive (Phase 1) and exposes two
transport surfaces: a GraphQL `executeReport` mutation and a catalog listing query.

`executeReport` runs **by report instance**: the input carries a `reportId` plus runtime-only
`filters`/`sort`/`pagination` — never a client-supplied `definitionKey` or `selection`. The
handler loads the stored `ReportingReport` row, applies the same row-visibility rule the
catalog enforces (`reportingIsReportVisible`), and forwards the row's own `definitionKey` +
`selection` to the engine, which merges them with the runtime params.

---

## Modules

| Module            | Aggregate                      | Purpose                                              |
| ----------------- | ------------------------------ | ---------------------------------------------------- |
| `report`          | `ReportingReport`              | Report metadata (name, categoryId FK, selection jsonb, visibility, system flag) |
| `report-category` | `ReportingReportCategory`      | Catalog categories: name (unique) + hex color for icon tint and catalog grouping |
| `report-favorite` | `ReportingReportFavorite`      | Per-account M2M pivot: account ↔ favorited report    |

### `report.categoryId` — FK to `report_category`

The `category` varchar field was replaced by a `categoryId` foreign key (`type: id`,
`nullable: false`, `index: index`). The relationship block:

```yaml
relationship:
  type: many-to-one
  field: category
  relationshipName: reports
  aggregateName: ReportingReportCategory
  modulePath: reporting/report-category
  key: id
```

The **child** (`report`) declares the FK; the **parent** (`report_category`) declares only
the inverse navigation property `reports` (no FK on the parent side — Aurora convention).

---

## Business Rules

| Rule ID                        | Description                                              |
| ------------------------------ | -------------------------------------------------------- |
| `BR-REPORT-001`                | *(derogated)* Superseded by "tenant scoping per declared tenant column": the engine adds a tenant predicate only for the table aliases a cube declares in `tenantColumns` — an alias with no entry gets no predicate. Independently of how many entries are declared, an absent account or an empty `account.dTenants` still fails closed before any SQL is built. |
| `BR-REPORT-002`                | Selection fields are validated against the cube whitelist before SQL is built |
| `BR-REPORT-003`                | Client-mode reports enforce a hard row cap (`REPORT_CLIENT_ROW_CAP`, default 50 000) |
| `BR-REPORT-FAVORITE-001`       | `accountId` on a favorite row comes exclusively from the JWT (`@CurrentAccount()`), never from client payload |
| `BR-REPORT-CATEGORY-001`       | `color` MUST be a valid `#rrggbb` hex string (7 chars, lowercase or uppercase). Enforced by `reportingAssertValidColor()` (`@app/reporting/report-category/shared`) called in the body of every write handler (create, bulk-create, update-by-id, bulk-update, upsert) before persistence. NOTE: core-back's varchar type handler ignores `rules.pattern` — FieldSchema alone cannot enforce this rule; handler-body validation is the real enforcement point. |
| `BR-REPORT-CATEGORY-002`       | `name` MUST be unique across all `report_category` rows. Enforced by a DB unique index on the `name` column (declared via `index: unique` in `report-category.aurora.yaml`). |

Full rule catalog (after `/business-rules:promote`): `cliter/reporting/business-rules/`

---

## Read-Only Database Pool — Environment Variables

The report engine executes all queries through a **dedicated read-only `pg` pool** (raw SQL,
not Sequelize/Drizzle) wired via the `REPORT_DB_POOL` DI token. Credentials are injected at
boot via environment variables.

**OPERATOR ACTION (Production)**: Add these to the SOPS-encrypted environment secrets
(same mechanism as `DB_PASSWORD`). The application will fail the `ReportPreflightService`
boot check if `REPORTS_DB_USER` connects with write access.

| Variable              | Required in prod | Default (dev fallback)         | Description                                                         |
| --------------------- | :--------------: | ------------------------------ | ------------------------------------------------------------------- |
| `REPORTS_DB_USER`     | YES              | `DB_USERNAME` → `'postgres'`   | PostgreSQL role name. MUST be read-only (no INSERT/UPDATE/DELETE).  |
| `REPORTS_DB_PASSWORD` | YES              | `DB_PASSWORD` → `''`           | Password for `REPORTS_DB_USER`. Manage via SOPS.                    |
| `REPORTS_DB_HOST`     | NO               | `DB_HOST` → `'localhost'`      | Database host. Defaults to the main DB host.                        |
| `REPORTS_DB_NAME`     | NO               | `DB_DATABASE` → `'aurora'`     | Database name. Defaults to the main DB name.                        |
| `REPORTS_DB_PORT`     | NO               | `DB_PORT` → `5432`             | Database port.                                                      |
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

The `ReportPreflightService` (`OnModuleInit`) verifies at boot that:
1. The role can connect (`SELECT current_user` succeeds).
2. An `INSERT` probe is **denied** (PG error 42501 or table-not-found).

If either check fails the application throws `InternalServerErrorException` and refuses to start.

---

## Cross-BC SQL Joins (D1-bis)

The design explicitly permits SQL-level cross-BC joins inside a `ReportCube` definition
(read-only, declared in `joins[]`). This is NOT a violation of `HR-BRIDGES-001` which
governs TypeScript imports, not SQL joins.

`tenantColumns` is **optional per alias** (harden-report-engine-extension-points, T-195 —
supersedes the "every table must declare an entry" rule): declare an entry only for a table
that actually carries its own tenant column in its owning bounded context; a pivot, a lookup,
or a BC declaring `hasTenant: false` (e.g. `production-planning`) gets NO entry and NO tenant
predicate. The engine still fails closed independently of how many entries are declared —
including none: an absent account or an empty `dTenants` is rejected before any SQL is built.

---

## OPERATOR NOTE — Dev schema reset required (D2)

This BC is **pre-production** (not deployed, no real data). The change from `report.category`
(varchar) to `report.categoryId` (FK to `report_category`) cannot be applied with
`sync({ alter: true })` alone — Sequelize's `alter` mode does not reliably replace a plain
column with a FK constraint.

**Any developer with an existing local `reporting` schema MUST:**

1. Drop the local `reporting` tables once:

   ```sql
   DROP TABLE IF EXISTS reporting_report_favorite;
   DROP TABLE IF EXISTS reporting_report;
   DROP TABLE IF EXISTS reporting_report_category;
   ```

2. Restart the backend — `sync({ alter: true })` will recreate all three tables with the
   correct schema, including `categoryId` FK and the new `report_category` table.

**There is NO data migration**: this is pre-production. `ReportingSystemReportLoaderService`
(`@app/reporting/shared/services/`, invoked from the generated `ReportingSeeder` in
`@api/reporting/reporting.seeder.ts`) converges declared `systemReports` idempotently at
boot; after the drop-and-recreate it re-seeds cleanly, resolving `categoryId` from the
`report_category` rows seeded beforehand by `ReportingSeedReportCategoriesService`.

---

## Open Questions

- RLS Phase 2: add row-level security policies (`ENABLE ROW LEVEL SECURITY` + `app.accessible_tenants`)
  as an additive layer without rewriting the engine (design D4 migration plan).
- `updateFrequency` enum values: to be determined by product when the first system reports ship.
- Color of the `IAM` category — handoff §7 does not list it. Default: `#71717a` (System/generic).
  Adjust once design confirms a distinct tone (e.g. indigo `#6366f1`).
- Whether to retire `CATEGORY_COLORS` (frontend hardcoded map) once all system reports have a
  non-null `categoryId` after the reseed — to be decided in Phase 3 apply.
