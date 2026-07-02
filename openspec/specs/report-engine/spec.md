# report-engine Specification

## Purpose

The declarative aggregation engine living in `@aurora` that lets a bounded context register a report cube (a whitelist of dimensions/measures, a per-table tenant column, and a `resultMode`) via dependency inversion (`provideReport`/`AURORA_REPORT`, mirroring `AURORA_WIDGET`) and execute it through a single contract `executeReport(key, { params, pagination?, sort?, filters? })`. The engine validates every instance selection against the cube's whitelist, always applies tenant scoping derived from `account.dTenants` for every table the cube references (scalar column → `IN`, array column → overlap `&&`), builds the SQL `GROUP BY` with a Sequelize POJO+raw builder, and resolves the query strategy from `resultMode`: `client` (single pass with a hard row cap and no partial data beyond the cap) or `server` (real server-side pagination with a stable `ORDER BY`, `WHERE` for dimension filters, `HAVING` for measure filters). Reports execute over a dedicated read-only database connection whose role is verified by a boot-time preflight that aborts application startup on failure.

## Requirements

### Requirement: Cube definition model

A report cube SHALL be a code-level definition object with fields: `key` (unique identifier string), `resultMode` (`'client' | 'server'`, default `'client'`), `dimensions` (whitelist array), `measures` (whitelist array), `joins` (optional join descriptors), and `tenantColumns` (map of table alias → tenant column definition with `column` string and `isArray` boolean). A cube without a `tenantColumns` entry for every table it references MUST be rejected at registration time as unexecutable.

#### Scenario: Cube registration fails when tenantColumns is incomplete

- **WHEN** a cube is registered via `provideReport` with a join that references a table not listed in `tenantColumns`
- **THEN** the engine throws an error at module initialization, naming the missing table, and the application boot fails

#### Scenario: Cube registration succeeds when all tables have tenant columns declared

- **WHEN** a cube is registered with `tenantColumns` entries for every table referenced (including joined tables)
- **THEN** the cube is available for execution via `executeReport`

### Requirement: Cube instance (selection) validated against whitelist

A report instance selection SHALL be a JSON object containing subsets of a cube's declared dimensions, measures, filters, and sort fields. The engine MUST reject any execution request whose selection references a dimension, measure, filter field, or sort field that is not present in the cube's whitelist.

#### Scenario: Selection with unknown dimension is rejected

- **WHEN** `executeReport` is called with a selection that names a dimension not declared in the cube
- **THEN** the engine throws a validation error before executing any SQL, naming the offending field

#### Scenario: Selection with unknown measure is rejected

- **WHEN** `executeReport` is called with a selection that names a measure not declared in the cube
- **THEN** the engine throws a validation error before executing any SQL, naming the offending field

#### Scenario: Selection with all fields in whitelist is accepted

- **WHEN** `executeReport` is called with a selection where every dimension, measure, filter, and sort field belongs to the cube's whitelist
- **THEN** the engine proceeds to SQL construction without a validation error

### Requirement: Cube registration by dependency inversion

Cubes SHALL be registered through the token `AURORA_REPORT` using the `provideReport` helper, following the same inversion pattern as `AURORA_WIDGET`. The engine MUST NOT import any cube definition directly from `@app`. No import `@aurora → @app` is permitted (HR-PORTS-001 COMPLY).

#### Scenario: Engine resolves registered cubes at runtime

- **WHEN** a module provides a cube via `provideReport({ key: 'sales-by-region', ... })`
- **THEN** the engine resolves it from the `AURORA_REPORT` token and makes it available for `executeReport('sales-by-region', ...)`

#### Scenario: Engine does not import @app cube modules directly

- **WHEN** the engine source is inspected
- **THEN** there are no import statements referencing `@app` or any application bounded context from within `@aurora/report-engine`

### Requirement: executeReport contract

The engine SHALL expose a single contract `executeReport(key: string, params: { params?: Record<string, unknown>; pagination?: PaginationInput; sort?: SortingState; filters?: ColumnFilter[] })` that returns a result shape `{ columns: ColumnMeta[]; rows: unknown[][]; meta: ResultMeta }`. The `ColumnMeta` array MUST list dimensions before measures, preserving their declaration order within each group.

#### Scenario: Result shape always contains columns, rows, and meta

- **WHEN** `executeReport` is called with a valid key and selection
- **THEN** the returned object contains a non-null `columns` array, a `rows` array, and a `meta` object

#### Scenario: Columns list dimensions first, then measures

- **WHEN** `executeReport` returns columns for a cube with both dimensions and measures
- **THEN** all dimension columns appear before any measure column in the `columns` array

### Requirement: Client result mode with hard row cap

When a cube's `resultMode` is `'client'`, the engine SHALL execute a single SQL query with a `LIMIT` equal to the configured hard row cap (default 50,000). If the raw result set exceeds the cap the engine MUST NOT return partial data rows; instead it MUST return a sentinel response `{ tooLarge: true, columns: [], rows: [], meta: { total: null } }` so the caller can surface the "result too large" state. Pagination parameters MUST be ignored in client mode.

#### Scenario: Result under cap returns rows normally

- **WHEN** `executeReport` runs in client mode and the query produces fewer rows than the cap
- **THEN** the result contains the full row set and `tooLarge` is absent or false

#### Scenario: Result over cap returns tooLarge sentinel

- **WHEN** `executeReport` runs in client mode and the query produces more rows than the cap
- **THEN** the result is `{ tooLarge: true, columns: [], rows: [], meta: { total: null } }` and no partial row data is included

#### Scenario: Pagination params are ignored in client mode

- **WHEN** `executeReport` is called in client mode with `pagination: { page: 2, pageSize: 20 }`
- **THEN** the engine executes a single full query (up to the cap) and the pagination params have no effect

### Requirement: Server result mode with stable pagination

When a cube's `resultMode` is `'server'`, the engine SHALL perform two queries: a `COUNT` over a subquery of the GROUP BY (to determine total group count), and a paginated query with `LIMIT`/`OFFSET` and a stable `ORDER BY` (tie-breaking by a deterministic secondary key). The `sort` parameter translates to an `ORDER BY` clause; the `filters` parameter translates dimension filters to `WHERE` and measure filters to `HAVING`. The engine MUST NOT apply the hard row cap in server mode.

#### Scenario: Server mode returns paginated rows and total count

- **WHEN** `executeReport` runs in server mode with `pagination: { page: 1, pageSize: 10 }`
- **THEN** the result `rows` contains at most 10 entries and `meta.total` is the total number of groups (not total rows in the source table)

#### Scenario: Dimension filter generates WHERE clause

- **WHEN** a filter targets a dimension column in server mode
- **THEN** the generated SQL contains a `WHERE` predicate for that column (not a `HAVING` clause)

#### Scenario: Measure filter generates HAVING clause

- **WHEN** a filter targets a measure (aggregate) column in server mode
- **THEN** the generated SQL contains a `HAVING` predicate for that column (not a `WHERE` clause)

#### Scenario: ORDER BY is stable with tie-breaking

- **WHEN** `executeReport` runs in server mode with a sort on a non-unique dimension
- **THEN** the generated SQL includes a secondary deterministic sort column so that two calls with the same params return the same row order

### Requirement: Tenant scoping always applied — scalar IN and array overlap

The engine SHALL ALWAYS add a tenant predicate for every table referenced by the cube, derived from `account.dTenants` provided by the authenticated context. For a `tenantColumns` entry where `isArray = false`, the predicate is `tenantColumn IN (:dTenants)`. For `isArray = true`, the predicate is `tenantColumn && ARRAY[:dTenants]` (overlap). No `executeReport` call may succeed without an authenticated account; no tenant predicate may be omitted for any declared table (implements BR-REPORT tenant-scoping-always).

#### Scenario: Scalar tenant column generates IN predicate

- **WHEN** `executeReport` is called and the cube declares a table with `isArray: false` for its tenant column
- **THEN** the generated SQL contains `WHERE <tenantColumn> IN (...)` for that table populated with `account.dTenants`

#### Scenario: Array tenant column generates overlap predicate

- **WHEN** `executeReport` is called and the cube declares a table with `isArray: true` for its tenant column
- **THEN** the generated SQL contains a `&&` overlap predicate for that table populated with `account.dTenants`

#### Scenario: Tenant predicate applied to every joined table

- **WHEN** `executeReport` is called on a cube with two joined tables, each with a `tenantColumns` entry
- **THEN** the generated SQL contains a tenant predicate for both tables, not just the primary table

#### Scenario: Unauthenticated call is rejected before SQL execution

- **WHEN** `executeReport` is called without an authenticated account in context
- **THEN** the engine throws an authorization error before constructing any SQL

### Requirement: Read-only DB connection and boot preflight

The engine SHALL use a dedicated second Sequelize connection pool configured with read-only database credentials (provisioned out-of-band via SOPS, referenced by documented environment variables). At application boot the engine MUST run a preflight check that verifies the read-only role exists and cannot perform writes (INSERT/UPDATE/DELETE). If the preflight fails, the engine MUST throw, aborting boot — it MUST NOT start in a degraded state silently serving reports over a write-capable connection.

#### Scenario: Successful preflight allows boot

- **WHEN** the application boots and the read-only role is correctly configured and write operations are denied for it
- **THEN** the preflight completes without error and the engine becomes ready to serve reports

#### Scenario: Preflight failure aborts boot

- **WHEN** the application boots and the read-only role is absent or has write permissions
- **THEN** the preflight throws an error that prevents the NestJS application from starting, and the error message names the specific failure (role missing / write permitted)

#### Scenario: Reports use the read-only pool, not the main pool

- **WHEN** `executeReport` executes a query
- **THEN** the query runs on the dedicated read-only connection pool, not on the primary application pool
