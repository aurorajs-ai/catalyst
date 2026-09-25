# report-engine Specification

## Purpose

The declarative aggregation engine living in `@aurora` that executes report cubes. A cube is a compile-time whitelist (dimensions, `aggregate` and `ratio` measures, declared filters, per-alias tenant columns and a `resultMode`) that each bounded context contributes with `ReportEngineModule.forFeature([...])`; the single registry owned by `ReportEngineModule.forRoot()` collects every contribution at boot and rejects duplicate keys. The engine executes a stored report instance through `executeReport(key, selection, account, params)`, where `params` carries only runtime `filters`, `sort` and `pagination`: it merges them into the stored selection, validates the result against the cube's whitelist and the operator registry, applies tenant scoping only to the aliases the cube declares, and compiles filters and sort through one path for both result modes (`WHERE` for dimensions and declared filters, `HAVING` for measures). `resultMode` decides only pagination: `client` (single pass with a hard row cap and no partial data beyond the cap) or `server` (server-side pagination with a stable `ORDER BY`). Reports execute over a dedicated read-only `pg` connection whose role is verified by a boot-time preflight that aborts application startup on failure.

## Requirements

### Requirement: Cube instance (selection) validated against whitelist

A report selection SHALL be validated against the cube before any SQL is built (supersedes BR-REPORT-002, see the proposal's rule actions). Every `dimensions` entry MUST be a cube dimension key; every `measures` entry MUST be a cube measure key; every filter `id` MUST be a dimension, measure, or declared-filter key; every filter `operator` MUST be allowed for its target — `eq` for a dimension, `gte` for a measure, and one of the declared `operators` for a declared filter; every filter `value` MUST satisfy that operator's value contract; filter ids MUST be unique within one filter list; every sort `id` MUST be a measure key or a dimension key present in the selection's `dimensions`. The same validation SHALL run on the effective selection at execution time and on every declared `systemReports` selection at registration time.

#### Scenario: Selection with unknown dimension is rejected

- **WHEN** `executeReport` is called with a selection that names a dimension not declared in the cube
- **THEN** the engine throws a validation error before executing any SQL, naming the offending field

#### Scenario: Selection with unknown measure is rejected

- **WHEN** `executeReport` is called with a selection that names a measure not declared in the cube
- **THEN** the engine throws a validation error before executing any SQL, naming the offending field

#### Scenario: Selection with all fields in whitelist is accepted

- **WHEN** `executeReport` is called with a selection where every dimension, measure, filter (id, operator and value) and sort field is valid for the cube
- **THEN** the engine proceeds to SQL construction without a validation error

#### Scenario: Filter on a declared filter key is accepted

- **WHEN** the effective filters contain `{ id: 'period', operator: 'within', value: { from, to } }` and the cube declares a filter `period` allowing `within`
- **THEN** validation passes

#### Scenario: Operator not allowed for the target is rejected

- **WHEN** a filter targets a dimension with operator `gte`
- **THEN** the engine throws a validation error naming the filter id and the operator, before executing any SQL

#### Scenario: Invalid value for the operator is rejected

- **WHEN** a `within` filter carries a `from` that is not an ISO-8601 instant with an explicit offset
- **THEN** the engine throws a validation error naming the filter id, before executing any SQL

#### Scenario: Duplicate filter ids are rejected

- **WHEN** one filter list contains two filters with the same `id`
- **THEN** the engine throws a validation error naming the duplicated id

#### Scenario: Sort on an unselected dimension is rejected

- **WHEN** the effective sort names a dimension key that is not in the selection's `dimensions`
- **THEN** the engine throws a validation error naming the sort id

#### Scenario: Invalid systemReports filter fails the boot

- **WHEN** a cube declares a system report whose selection filter uses an operator the target does not allow
- **THEN** registration throws naming the cube and the system report, and the application boot fails

### Requirement: Cube registration by dependency inversion

Cubes SHALL reach the engine by inversion: the engine's root module (`forRoot`) is imported ONCE and owns the single cube registry, the execution service, the read-only pool and the preflight; each bounded context contributes its cubes by importing the engine's feature module (`forFeature([cubes])`) in its own `@api` module, which validates each cube and provides only the contribution. At boot, before any application-bootstrap hook runs, the single registry SHALL collect every contribution from every module and SHALL reject two cubes with the same `key`, even when they come from different bounded contexts. Execution, the catalog and the system-report loader SHALL read only that single registry. A cube that no module contributes is not registered. The engine MUST NOT import any cube definition directly from `@app`, and MUST NOT rely on a global module to see contributions. No import `@aurora → @app` is permitted (HR-PORTS-001 COMPLY).

#### Scenario: Engine resolves registered cubes at runtime

- **WHEN** a bounded-context module other than the one importing the root module contributes cube `sales-by-region` via the feature module
- **THEN** the single registry resolves it and `executeReport('sales-by-region', ...)` executes it

#### Scenario: Engine does not import @app cube modules directly

- **WHEN** the engine source is inspected
- **THEN** there are no import statements referencing `@app` or any application bounded context from within `@aurora/report-engine`

#### Scenario: Duplicate cube key across bounded contexts fails the boot

- **WHEN** two modules contribute cubes with the same `key`
- **THEN** the application boot fails with an error naming the duplicated key

#### Scenario: Feature module alone does not create a registry

- **WHEN** a module imports only the feature module
- **THEN** it contributes cubes but provides no registry, execution service or pool of its own

### Requirement: executeReport contract

The engine SHALL expose `executeReport(key, selection, account, params)` where `params` carries only runtime values: `filters?: ReportFilter[]`, `sort?: ReportSort[]`, `pagination?: ReportPagination`. A `ReportFilter` is `{ id, operator, value }` where `operator` is one of `eq | gte | within` and `value` is an object with optional `text`, `number`, `boolean`, `from`, `to`. The engine SHALL build the effective selection from the stored selection and the runtime params before validation: a runtime filter replaces the stored filter with the same `id`, stored filters with other ids are kept, and a non-empty runtime sort replaces the stored sort (an absent or empty runtime sort keeps the stored sort). The result shape is `{ columns: ColumnMeta[]; rows: unknown[][]; meta: ResultMeta }` (or the too-large sentinel), with dimensions listed before measures in declaration order of the selection. There is no open-ended `params` map.

#### Scenario: Result shape always contains columns, rows, and meta

- **WHEN** `executeReport` is called with a valid key and selection
- **THEN** the returned object contains a non-null `columns` array, a `rows` array, and a `meta` object

#### Scenario: Columns list dimensions first, then measures

- **WHEN** `executeReport` returns columns for a cube with both dimensions and measures
- **THEN** all dimension columns appear before any measure column in the `columns` array

#### Scenario: Unregistered cube key is rejected with not-found

- **WHEN** `executeReport` is called with a key that no registered cube matches
- **THEN** the engine throws a not-found error naming the key before any SQL is built

#### Scenario: Runtime filter replaces the stored filter with the same id

- **WHEN** the stored selection has filter `{ id: 'is_active', operator: 'eq', value: { boolean: true } }` and the runtime params carry `{ id: 'is_active', operator: 'eq', value: { boolean: false } }`
- **THEN** the executed SQL binds `false` for `is_active` and does not bind `true`

#### Scenario: Stored filters with other ids are kept

- **WHEN** the stored selection has a filter on `is_active` and the runtime params carry only a filter on `period`
- **THEN** the executed SQL contains both predicates

#### Scenario: Non-empty runtime sort replaces the stored sort

- **WHEN** the stored sort is `[{ id: 'total_accounts', desc: true }]` and the runtime sort is `[{ id: 'role', desc: false }]`
- **THEN** the primary `ORDER BY` term is the `role` expression ascending and the stored sort is not applied

#### Scenario: Empty runtime sort keeps the stored sort

- **WHEN** the stored sort is `[{ id: 'total_accounts', desc: true }]` and the runtime sort is `[]`
- **THEN** the primary `ORDER BY` term is the `total_accounts` aggregate descending

### Requirement: Client result mode with hard row cap

When a cube's `resultMode` is `'client'`, the engine SHALL execute a single SQL query — carrying the same compiled filters and ordering as server mode — with a `LIMIT` equal to the configured hard row cap plus one (default cap 50,000, BR-REPORT-003). If the result exceeds the cap the engine MUST NOT return partial data rows; instead it MUST return the sentinel `{ tooLarge: true, columns: [], rows: [], meta: { total: null } }`. Pagination parameters MUST be ignored in client mode.

#### Scenario: Result under cap returns rows normally

- **WHEN** `executeReport` runs in client mode and the query produces fewer rows than the cap
- **THEN** the result contains the full row set and `tooLarge` is absent or false

#### Scenario: Result over cap returns tooLarge sentinel

- **WHEN** `executeReport` runs in client mode and the query produces more rows than the cap
- **THEN** the result is `{ tooLarge: true, columns: [], rows: [], meta: { total: null } }` and no partial row data is included

#### Scenario: Pagination params are ignored in client mode

- **WHEN** `executeReport` is called in client mode with `pagination: { page: 2, pageSize: 20 }`
- **THEN** the engine executes a single full query (up to the cap) and the pagination params have no effect

#### Scenario: Client mode applies filters in SQL

- **WHEN** `executeReport` runs in client mode with an effective `within` filter
- **THEN** the single executed query contains the compiled interval predicate in its `WHERE` clause and the row cap is evaluated on the filtered result

### Requirement: Server result mode with stable pagination

When a cube's `resultMode` is `'server'`, the engine SHALL perform two queries over the same compiled filters: a `COUNT` over a subquery of the grouped query (total group count) and a paginated query with `LIMIT`/`OFFSET` and the compiled `ORDER BY` plus a deterministic tie-breaker. Page and page size are clamped (page ≥ 1, 1 ≤ pageSize ≤ 1000). The engine MUST NOT apply the hard row cap in server mode.

#### Scenario: Server mode returns paginated rows and total count

- **WHEN** `executeReport` runs in server mode with `pagination: { page: 1, pageSize: 10 }`
- **THEN** the result `rows` contains at most 10 entries and `meta.total` is the total number of groups (not total rows in the source table)

#### Scenario: Dimension filter generates WHERE clause

- **WHEN** a filter targets a dimension column in server mode
- **THEN** the generated SQL contains a `WHERE` predicate for that column (not a `HAVING` clause)

#### Scenario: Measure filter generates HAVING clause

- **WHEN** a filter targets a measure (aggregate) column in server mode
- **THEN** the generated SQL contains a `HAVING` predicate for that column (not a `WHERE` clause)

#### Scenario: COUNT and data queries share the same filters

- **WHEN** `executeReport` runs in server mode with a dimension filter and a measure filter
- **THEN** both the COUNT query and the data query contain the same `WHERE` and `HAVING` predicates with the same bound values

#### Scenario: ORDER BY is stable with tie-breaking

- **WHEN** `executeReport` runs in server mode with a sort on a non-unique measure
- **THEN** the generated SQL includes the first selected dimension as a secondary sort term so that two calls with the same params return the same row order

#### Scenario: No tie-breaker without selected dimensions

- **WHEN** a selection has no dimensions and the effective sort is `[{ id: 'total_accounts', desc: true }]`
- **THEN** the `ORDER BY` contains only the `total_accounts` aggregate term and no dimension of the cube; with no sort at all no `ORDER BY` is emitted

### Requirement: Read-only DB connection and boot preflight

The engine SHALL execute every report over a dedicated `pg` connection pool configured with read-only database credentials (provisioned out-of-band via SOPS, referenced by documented environment variables). At application boot the engine MUST run a preflight check that verifies the read-only role exists and cannot perform writes (INSERT/UPDATE/DELETE). If the preflight fails, the engine MUST throw, aborting boot — it MUST NOT start in a degraded state silently serving reports over a write-capable connection.

#### Scenario: Successful preflight allows boot

- **WHEN** the application boots and the read-only role is correctly configured and write operations are denied for it
- **THEN** the preflight completes without error and the engine becomes ready to serve reports

#### Scenario: Preflight failure aborts boot

- **WHEN** the application boots and the read-only role is absent or has write permissions
- **THEN** the preflight throws an error that prevents the NestJS application from starting, and the error message names the specific failure (role missing / write permitted)

#### Scenario: Reports use the read-only pool, not the main pool

- **WHEN** `executeReport` executes a query
- **THEN** the query runs on the dedicated read-only pool, not on the primary application pool

### Requirement: Report cube definition model

A report cube SHALL be a code-level definition object with fields: `key` (unique identifier string), `resultMode` (`'client' | 'server'`), `primaryTableAlias` and `primaryTableSql`, `dimensions` (whitelist array), `measures` (whitelist array of `aggregate` or `ratio` measures), optional `filters` (declared filters, separate from dimensions), optional `joins` (each with a declared `cardinality`), optional `baseFilter`, `tenantColumns` (map of table alias → tenant column declaration with `column`, `isArray` and optional `nullable`), optional `requiredPermissions`, and `systemReports` (at least one entry, BR-REPORT-004). `tenantColumns` MAY omit any alias: an entry is declared exactly for the tables that carry a tenant column in their owning bounded context. A cube MUST be rejected at registration time when two of its dimension, measure, or declared-filter keys collide. The cube MUST NOT declare time grains or a display name (neither exists in the model).

#### Scenario: Cube without tenant column entries registers

- **WHEN** a cube whose tables carry no tenant column is registered with `tenantColumns: {}`
- **THEN** registration succeeds and the cube is available for execution

#### Scenario: Cube with a partial tenantColumns map registers

- **WHEN** a cube with a primary table and two joins declares a `tenantColumns` entry only for the primary table alias
- **THEN** registration succeeds

#### Scenario: Colliding keys reject registration

- **WHEN** a cube declares a dimension and a declared filter with the same key
- **THEN** registration throws an error naming the cube and the duplicated key, and the application boot fails

### Requirement: Tenant scoping per declared tenant column

The engine SHALL add a tenant predicate derived from `account.dTenants` for every alias that has an entry in the cube's `tenantColumns`, and no predicate for an alias without an entry (supersedes BR-REPORT-001, see the proposal's rule actions). For `isArray = false` the predicate is `col = ANY($bind)`; for `isArray = true` it is `col && $bind`; `nullable = true` wraps either in `(col IS NULL OR …)`. Independently of how many entries the cube declares — including none — an absent account MUST be rejected with an authorization error and an empty `dTenants` MUST be rejected before any SQL is built.

#### Scenario: Scalar tenant column generates ANY predicate

- **WHEN** `executeReport` is called and the cube declares a table with `isArray: false` for its tenant column
- **THEN** the generated SQL contains `<tenantColumn> = ANY(...)` bound to `account.dTenants`

#### Scenario: Array tenant column generates overlap predicate

- **WHEN** `executeReport` is called and the cube declares a table with `isArray: true` for its tenant column
- **THEN** the generated SQL contains a `&&` overlap predicate for that table bound to `account.dTenants`

#### Scenario: One predicate per declared entry, none for undeclared aliases

- **WHEN** a cube with a primary table and two joins declares a `tenantColumns` entry only for the primary table
- **THEN** the generated SQL contains exactly one tenant predicate

#### Scenario: Cube without entries produces no tenant predicate but still requires tenants

- **WHEN** `executeReport` runs on a cube with `tenantColumns: {}` for an account with a non-empty `dTenants`
- **THEN** the generated SQL contains no tenant predicate and the execution succeeds

#### Scenario: Empty dTenants is rejected even without tenant entries

- **WHEN** `executeReport` runs on a cube with `tenantColumns: {}` for an account whose `dTenants` is empty
- **THEN** the engine throws an authorization error before constructing any SQL

#### Scenario: Unauthenticated call is rejected before SQL execution

- **WHEN** `executeReport` is called without an authenticated account in context
- **THEN** the engine throws an authorization error before constructing any SQL

### Requirement: Declared cube filters

A cube MAY declare filters separate from its dimensions. Each declared filter SHALL have a `key`, a display `label`, a `widget`, a non-empty list of allowed `operators`, and a SQL `target` that is either an `expression` (one SQL expression) or an `interval` (a start and an end SQL expression). A declared filter MUST NOT enter the `GROUP BY`, the `SELECT` list, or the result columns; it only contributes a `WHERE` predicate. Registration MUST fail when a declared filter lists an operator that does not accept its target kind, or when its widget emits an operator that the filter does not list. The only widget is `dateRange`, which emits `within`.

#### Scenario: A declared filter narrows rows without adding a column

- **WHEN** a report is executed with a filter on a declared filter key
- **THEN** the SQL contains the compiled predicate in `WHERE`, the `GROUP BY` is unchanged, and the result columns contain no entry for the filter

#### Scenario: Operator incompatible with the target kind fails registration

- **WHEN** a cube declares a filter with an `interval` target and `operators: ['eq']`
- **THEN** registration throws naming the cube, the filter key and the operator

#### Scenario: Widget operator missing from the declared operators fails registration

- **WHEN** a cube declares a filter with `widget: 'dateRange'` whose `operators` do not include `within`
- **THEN** registration throws naming the cube and the filter key

### Requirement: Filter operator registry

The engine SHALL compile every filter through a registry keyed by operator, using the Aurora Query DSL operator names where the semantics match. Each entry SHALL declare which target kinds it accepts, validate the filter value, and compile a predicate whose values are bound parameters — no filter value is ever interpolated into SQL text. The registry SHALL contain exactly:

| Operator | Target kind | Value contract | Compiled predicate |
| --- | --- | --- | --- |
| `eq` | expression | exactly one of `text`, `number`, `boolean` | `expr = $v` |
| `gte` | expression | `number` only | `expr >= $v` |
| `within` | interval | `from` and `to` only, each an ISO-8601 instant with an explicit offset | `start >= $from AND end < $to` |

`within` is a report-engine operator: the DSL `between` is inclusive on one field and is not reused. An inverted range (`from` not before `to`) is not rejected by validation; it simply matches no interval whose end is not before its start.

#### Scenario: eq binds its value

- **WHEN** a dimension filter `{ id: 'is_active', operator: 'eq', value: { boolean: true } }` is compiled
- **THEN** the predicate is the dimension expression `=` a bound parameter whose value is `true`

#### Scenario: gte on a measure binds a number

- **WHEN** a measure filter `{ id: 'total_accounts', operator: 'gte', value: { number: 5 } }` is compiled
- **THEN** the predicate is the measure's compiled aggregate expression `>=` a bound parameter whose value is `5`

#### Scenario: within compiles a half-open interval containment

- **WHEN** a declared filter with target `interval(evt.start_at, evt.end_at)` receives `{ from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' }`
- **THEN** the predicate is `evt.start_at >= $from AND evt.end_at < $to` with both instants bound as parameters

#### Scenario: A value carrying SQL is only ever bound

- **WHEN** an `eq` filter carries `text: "x'; DROP TABLE iam_account; --"`
- **THEN** the generated SQL text does not contain the value and the value is sent as a bound parameter

#### Scenario: A date-only value is rejected for within

- **WHEN** a `within` filter carries `from: '2026-09-01'`
- **THEN** the engine throws a validation error naming the filter id before executing any SQL

### Requirement: One filter and sort compilation path for both result modes

The engine SHALL compile the effective filters and sort once, identically for `client` and `server` result modes: dimension filters and declared filters become `WHERE` predicates (after tenant predicates and `baseFilter`), measure filters become `HAVING` predicates, and the effective sort becomes the `ORDER BY` followed by the tie-breaker. A dimension filter SHALL apply whether or not the dimension is in the selection. `resultMode` SHALL decide only between the capped single query and the COUNT + paginated pair. Stored default filters and sort SHALL therefore apply in both modes.

#### Scenario: Same filters produce the same predicates in both modes

- **WHEN** the same cube selection and effective filters are executed once with `resultMode: 'client'` and once with `resultMode: 'server'`
- **THEN** both executions contain the same `WHERE` and `HAVING` predicates with the same bound values

#### Scenario: Stored default sort applies in client mode

- **WHEN** a client-mode report's stored selection declares `sort: [{ id: 'total_accounts', desc: true }]` and no runtime sort is sent
- **THEN** the executed query orders by the `total_accounts` aggregate descending

#### Scenario: Filter on an unselected dimension applies

- **WHEN** a filter targets a cube dimension that is not in the selection's `dimensions`
- **THEN** the `WHERE` clause contains its predicate and the `GROUP BY` does not contain that dimension

### Requirement: Measure kinds — aggregate and ratio

A cube measure SHALL be either `kind: 'aggregate'` (an `aggregateFunction` over an `expression` of a `tableAlias`, compiled `FN(expression)`) or `kind: 'ratio'` (a `numerator` and a `denominator`, each the key of an `aggregate` measure of the same cube, compiled `(numerator)::numeric / NULLIF((denominator)::numeric, 0)`). A ratio MAY be selected, filtered and sorted without selecting its base measures, and every use of a measure — `SELECT`, `HAVING`, `ORDER BY` — SHALL use the same compiled expression. Registration MUST fail when a ratio references a key that does not exist or that is not an `aggregate` measure. The cardinality guard SHALL evaluate a ratio through its two base measures and SHALL evaluate every measure referenced by the selection, the effective filters and the effective sort.

#### Scenario: Ratio compiles with a zero-safe denominator

- **WHEN** a selection includes ratio `kg_per_hour` with numerator `kilos` (`SUM(evt.total_weight / 1000.0)`) and denominator `hours` (`SUM(evt.total_duration / 3600.0)`)
- **THEN** the `SELECT` contains `(SUM(evt.total_weight / 1000.0))::numeric / NULLIF((SUM(evt.total_duration / 3600.0))::numeric, 0) AS "kg_per_hour"`

#### Scenario: Zero denominator yields NULL, not an error

- **WHEN** a group's denominator aggregate is `0`
- **THEN** the ratio value for that group is `NULL` and the query does not fail

#### Scenario: Ratio referencing a missing measure fails registration

- **WHEN** a cube declares a ratio whose denominator key is not a measure of the cube
- **THEN** registration throws naming the cube, the ratio key and the missing key

#### Scenario: Ratio referencing another ratio fails registration

- **WHEN** a cube declares a ratio whose numerator is itself a ratio measure
- **THEN** registration throws naming the cube and the ratio key

#### Scenario: Unsafe base measure makes the ratio unsafe

- **WHEN** a ratio's numerator is a `SUM` on the fact table and the cube has a `many` join
- **THEN** the cardinality guard rejects the selection naming the ratio key

#### Scenario: Measure used only by a filter is cardinality-checked

- **WHEN** the effective filters contain a `gte` filter on a `SUM` measure made unsafe by a `many` join, and the selection does not include that measure
- **THEN** the cardinality guard rejects the execution naming that measure
