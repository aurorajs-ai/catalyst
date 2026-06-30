# Bounded Context: `reporting`

## Purpose

The `reporting` BC provides the report catalog — a registry of named, tenant-scoped
analytical queries (`ReportCube` definitions) that users can browse, favorite, and execute.

It consumes the `@aurora/report-engine` framework primitive (Phase 1) and exposes two
transport surfaces: a GraphQL `executeReport` mutation and a catalog listing query.

---

## Modules

| Module            | Aggregate        | Purpose                                              |
| ----------------- | ---------------- | ---------------------------------------------------- |
| `report`          | `Report`         | Report metadata (name, category, selection jsonb, visibility, system flag) |
| `report-favorite` | `ReportFavorite` | Per-account M2M pivot: account ↔ favorited report    |

---

## Business Rules

| Rule ID                        | Description                                              |
| ------------------------------ | -------------------------------------------------------- |
| `BR-REPORT-001`                | Tenant scoping is always applied — no report executes without a valid `account.dTenants` |
| `BR-REPORT-002`                | Selection fields are validated against the cube whitelist before SQL is built |
| `BR-REPORT-003`                | Client-mode reports enforce a hard row cap (`REPORT_CLIENT_ROW_CAP`, default 50 000) |
| `BR-REPORT-FAVORITE-001`       | `accountId` on a favorite row comes exclusively from the JWT (`@CurrentAccount()`), never from client payload |

Full rule catalog (after `/business-rules:promote`): `cliter/reporting/business-rules/`

---

## Read-Only Database Pool — Environment Variables

The report engine executes all queries through a **dedicated read-only Sequelize pool** wired
via the `REPORT_DB_POOL` DI token. Credentials are injected at boot via environment variables.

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

Each table referenced in a join MUST declare a `tenantColumns` entry — the engine will
reject cube registration if any table is missing its tenant column declaration.

---

## Open Questions

- RLS Phase 2: add row-level security policies (`ENABLE ROW LEVEL SECURITY` + `app.accessible_tenants`)
  as an additive layer without rewriting the engine (design D4 migration plan).
- `updateFrequency` enum values: to be determined by product when the first system reports ship.
