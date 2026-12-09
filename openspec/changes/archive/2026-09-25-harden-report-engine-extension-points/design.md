## Context

See `proposal.md` — Why. Current state that shapes the approach:

- The engine (`backend/src/@aurora/modules/report-engine/`) builds raw SQL over a read-only `pg`
  pool with named `$bind` placeholders translated to positional ones in
  `ReportQueryBuilder.toPositionalParams`. Cubes arrive by DI (`AURORA_REPORT`); boot validation is
  `validateCubeRegistration`.
- The measure expression `FN(expr)` is written three times (builder SELECT, server-mode HAVING,
  server-mode ORDER BY). Filter routing and ORDER BY live only in `ServerMode`; `ClientMode` gets
  neither.
- `ReportTenantScoper.buildPredicates` already iterates `cube.tenantColumns` entries — only the
  validator forces one entry per alias.
- The catalog handler hand-rolls row visibility (`tenantOk && visibilityOk`,
  `reporting-get-reporting-catalog-report.handler.ts:90-96`) and the execution-cache handler
  re-derives the row by `definitionKey` + tenant scope.
- `reporting-report.graphql` is a generated file with hand-maintained additional-API sections;
  `@api/graphql.ts` is produced by `pnpm --filter aurora-back graphql:types`
  (`backend/generate-typings.ts`) and `frontend/src/app/aurora.types.ts` by
  `pnpm --filter aurora-front graphql:types` (`frontend/codegen.ts`, reads the backend SDL).
- `usePaginatedDataTable` hands `paginate` a DSL `query` whose `order` always carries the `rowId`
  fallback (`buildSortOrder`), while `binding.state().sorting` exposes the raw TanStack
  `SortingState`.

Driving example (T-196, out of scope here — it must only become expressible): a cube over
`production_planning_production_order_position_event evt` (no tenant column anywhere), dimensions
product/batch/user/equipment/process via `one` joins, measures `kilos` and `hours` and the ratio
`kg_per_hour`, a date filter "event inside [from, to]" on `timestamptz` instants, `resultMode:
'client'`.

## Goals / Non-Goals

**Goals:**

- One typed contract per concept (filter, sort, pagination, execute input) shared by engine,
  GraphQL and frontend.
- Three extension points, each "add one entry": an operator (registry entry), a measure kind (union
  member + compile branch), a filter widget (enum value + form branch + widget→operator entry).
- One SQL compilation path; result modes only decide cap vs pagination.

**Non-Goals:**

- Mapping engine validation errors (`SelectionValidationError`, `CardinalityError`) to HTTP 400 /
  i18n messages — today they surface as the viewer's error state; unchanged.
- Letting a runtime call remove a stored default filter (no case; a runtime filter can only replace
  one with the same id).
- Validating that `tenantColumns` keys are real aliases (a mistyped key still scopes by its column
  expression; no incident).

## Decisions

### D1 — `tenantColumns` optional per alias (BR-REPORT-001 derogated)

`tenantColumns: Record<string, TenantColumnDeclaration>` keeps its type; `validateCubeRegistration`
drops the per-alias loop (`report-cube.validator.ts:18-29`) and `collectRequiredTableAliases`.
`ReportTenantScoper` is unchanged: it already emits one predicate per declared entry, and
`assertAuthenticated` (absent account → 401, empty `dTenants` → 403) still runs before anything else,
even when the map is empty. The skill states the authoring rule: declare an entry for every table
that HAS a tenant column, verified in the owning BC's Drizzle schema / YAML; a pivot or lookup
without its own column gets no entry. `accounts-by-role` keeps only `acc` (`iam_account.d_tenants`
is the only tenant column among `iam_account`, `iam_role_account`, `iam_role` — verified in
`iam-drizzle-account.schema.ts:32`; the three YAMLs declare `hasTenant: false`). The row set is
identical: today's `ra` and `r` entries repeat the same `acc.d_tenants` predicate.

Alternative rejected: a `tenantColumns: 'none'` marker. It adds a second way to say "nothing" and
still forces authors to reason per alias.

### D2 — Execute by report instance, visibility reused

Input (engine-agnostic, `@app` handler):

```ts
export interface ExecuteReportInput {
  reportId: string;
  filters?: ReportFilter[];
  sort?: ReportSort[];
  pagination?: ReportPagination;
}
```

Pipeline of `ReportingExecuteReportReportHandler.main(payload, handlerMeta)` (the unused
`_constraint` parameter is removed):

1. No `currentAccount` → `UnauthorizedException` (unchanged).
2. Load the row with `ReportingFindReportByIdService` (new DI binding
   `REPORTING_FIND_REPORT_BY_ID_SERVICE` in `reporting.module.ts`). Missing → `NotFoundException`.
3. `reportingIsReportVisible(report, account)` false → the SAME `NotFoundException` message (no
   existence oracle).
4. `executeReportService.executeReport(report.definitionKey, report.selection, reportAccount,
   { filters, sort, pagination })`.
5. Fire-and-forget cache update with `{ reportId: report.id, rowCount }` — ONLY when
   `report.tenantId != null`. A shared row (`tenantId == null`, every system report) is executed by
   accounts of different tenants; writing its `lastRowCount`/`lastRunAt` would show tenant A's row
   count and run time to tenant B in the catalog. The decision lives in the execute handler (where
   the row is known), so the cache handler never receives a shared row.

The visibility rule is extracted from the catalog handler into
`backend/src/@app/reporting/report/shared/functions/reporting-is-report-visible.function.ts`
(+ `index.ts` sub-barrel, same pattern as `report-category/shared/functions/`):

```ts
export interface ReportVisibilityAccount { id: string; dTenants: string[] }
export interface ReportVisibilityRow { tenantId?: string | null; isSystem: boolean; accountId?: string | null }
export function reportingIsReportVisible(report: ReportVisibilityRow, account: ReportVisibilityAccount): boolean
// (report.tenantId == null || account.dTenants.includes(report.tenantId))
//   && (report.isSystem === true || report.accountId === account.id)
```

The catalog handler replaces its inline filter with this function. The permission gate
(`reporting.report.get`) is the `@Auth` on both transports; cube `requiredPermissions` stays in the
engine (Forbidden). `UpdateExecutionCacheInput` becomes `{ reportId, rowCount }` and the handler
updates by id directly — the `definitionKey` + tenant lookup disappears because the row was already
resolved and visibility-checked (it also fixes that two rows sharing a `definitionKey` could receive
each other's cache).

Merge of stored defaults with runtime values lives in the ENGINE (generic, identical for any
consumer), in `report-selection.merge.ts`:

```ts
export function mergeRuntimeIntoSelection(stored: ReportSelection, runtime: ExecuteReportParams): ReportSelection
// filters: stored filters whose id is not in runtime, then every runtime filter
// sort:    runtime.sort?.length ? runtime.sort : (stored.sort ?? [])
// dimensions / measures: stored, untouched
```

Validation runs on the merged (effective) selection, so a bad stored default and a bad runtime
value fail the same way.

The transport input is mapped to `ExecuteReportInput` in one explicit function beside the handler
(`toExecuteReportInput`, GraphQL enum → engine literal via a typed lookup; HR-ACL-001: no double
cast). The REST controller drops `@Body('constraint')` and shares the handler (HR-FLOWS-001).

### D3 — One typed filter contract

Engine types (`report-cube.types.ts`), mirrored field-for-field in
`frontend/src/@aurora/modules/report-viewer/report-viewer.types.ts`:

```ts
export const REPORT_FILTER_OPERATOR = {
  EQ: WHERE_OPERATOR.EQ,   // 'eq'  — @aurorajs.dev/core-back vocabulary
  GTE: WHERE_OPERATOR.GTE, // 'gte'
  WITHIN: 'within',        // report-engine only, see D5
} as const;
export type ReportFilterOperator = (typeof REPORT_FILTER_OPERATOR)[keyof typeof REPORT_FILTER_OPERATOR];

export interface ReportFilterValue {
  text?: string;
  number?: number;
  boolean?: boolean;
  from?: string; // ISO-8601 instant with offset
  to?: string;
}
export interface ReportFilter { id: string; operator: ReportFilterOperator; value: ReportFilterValue }
export interface ReportSort { id: string; desc: boolean }             // was SortingState
export interface ReportPagination { page: number; pageSize: number }  // was PaginationInput
export interface ExecuteReportParams { filters?: ReportFilter[]; sort?: ReportSort[]; pagination?: ReportPagination }
```

`ColumnFilter` → `ReportFilter` ends the collision with the data-table `ColumnFilter`;
`SortingState` → `ReportSort` because the engine type is ONE item while TanStack's `SortingState` is
the array. The value is one flat object (not a per-operator union) because GraphQL input types
cannot express unions; the registry entry validates which fields are present.

GraphQL (hand-maintained sections of `reporting-report.graphql`):

```graphql
enum ReportingReportFilterOperatorEnum { eq gte within }
enum ReportingReportFilterWidgetEnum { dateRange }
enum ReportingReportResultModeEnum { client server }

input ReportingReportFilterValueInput {
  text: GraphQLString
  number: GraphQLFloat
  boolean: GraphQLBoolean
  from: GraphQLISODateTime
  to: GraphQLISODateTime
}
input ReportingReportFilterInput {
  id: GraphQLString!
  operator: ReportingReportFilterOperatorEnum!
  value: ReportingReportFilterValueInput!
}
input ReportingReportSortInput { id: GraphQLString! desc: GraphQLBoolean! }
input ReportingReportPaginationInput { page: GraphQLInt! pageSize: GraphQLInt! }
input ReportingExecuteReportInput {
  reportId: ID!
  filters: [ReportingReportFilterInput!]
  sort: [ReportingReportSortInput!]
  pagination: ReportingReportPaginationInput
}
```

Enum values are lowercase/camelCase on purpose (the project's other enums are UPPER): the wire value
must equal the DSL / engine literal so no translation table is needed beyond the TS enum→literal
lookup. `GraphQLISODateTime` is a passthrough scalar in this stack, so ISO validation stays in the
`within` entry. The SDL comment "Optional client-side filter override" disappears with the JSON
fields.

### D4 — Declared filters (`CubeFilter`)

```ts
export const REPORT_FILTER_WIDGET = { DATE_RANGE: 'dateRange' } as const;
export type ReportFilterWidget = (typeof REPORT_FILTER_WIDGET)[keyof typeof REPORT_FILTER_WIDGET];

export interface ReportExpressionTarget { kind: 'expression'; sql: string }
export interface ReportIntervalTarget { kind: 'interval'; startSql: string; endSql: string }
export type ReportFilterTarget = ReportExpressionTarget | ReportIntervalTarget;

export interface CubeFilter {
  key: string;
  label: string;
  widget: ReportFilterWidget;
  operators: ReportFilterOperator[];
  target: ReportFilterTarget;
}
// ReportCube gains:  filters?: CubeFilter[];
```

Widget → emitted operator is one const map shared by boot validation:
`REPORT_FILTER_WIDGET_OPERATOR = { dateRange: 'within' }`. Boot checks per filter: `operators`
non-empty; each operator's registry entry accepts `target.kind`; the widget's operator is listed.
Keys must be unique across dimensions ∪ measures ∪ filters (filter ids resolve against the union).

The catalog handler derives descriptors from the cube it already resolves through the registry:
`cube.filters?.map(({ key, label, widget, operators }) => ({ id: key, label, widget, operators })) ?? []`.

T-196's filter, expressible now:

```ts
filters: [{
  key: 'period', label: 'Periodo', widget: 'dateRange', operators: ['within'],
  target: { kind: 'interval', startSql: 'evt.start_at', endSql: 'evt.end_at' },
}]
```

The frontend `dateRange` widget emits `from = new Date(y, m - 1, d).toISOString()` and
`to = new Date(y2, m2 - 1, d2 + 1).toISOString()` (local start of the picked day / of the day after),
in a pure helper `report-date-range.ts` next to the filter form. The backend compiles
`evt.start_at >= $from AND evt.end_at < $to`, which equals "from ≤ start_at AND end_at ≤ end of the
`to` day" in the user's zone. The `text`/`select` branches of `ReportFilterFormComponent` and
`FilterDescriptor.options` are removed: no descriptor can produce them, and a widget comes back as
one enum value + one form branch + one map entry when a case appears.

Alternative rejected: modelling the date filter as a dimension. A dimension enters `GROUP BY` and
`SELECT`; a range over two columns is not a grouping.

### D5 — Operator registry (`report-filter-operators.ts`)

```ts
export interface CompiledPredicate { sql: string; binds: Record<string, unknown> }
export interface ReportFilterOperatorEntry {
  targetKinds: ReadonlyArray<ReportFilterTarget['kind']>;
  assertValue(value: ReportFilterValue, context: { cubeKey: string; filterId: string }): void;
  compile(target: ReportFilterTarget, value: ReportFilterValue, bindKey: string): CompiledPredicate;
}
export const REPORT_FILTER_OPERATORS: Record<ReportFilterOperator, ReportFilterOperatorEntry>;
export const DIMENSION_FILTER_OPERATORS: readonly ReportFilterOperator[] = ['eq'];
export const MEASURE_FILTER_OPERATORS: readonly ReportFilterOperator[] = ['gte'];
```

Typing the registry as `Record<ReportFilterOperator, …>` makes the compiler demand an entry for
every operator: adding one = one const member + one entry.

| Operator | Accepts | `assertValue` | `compile` |
| --- | --- | --- | --- |
| `eq` | expression | exactly one of `text`/`number`/`boolean`, nothing else | `(<sql>) = $<k>` |
| `gte` | expression | `number` only, finite | `(<sql>) >= $<k>` |
| `within` | interval | `from` + `to` only; each matches `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z\|[+-]\d{2}:\d{2})$` and `Date.parse` is finite | `(<start>) >= $<k>_from AND (<end>) < $<k>_to` |

DSL mismatch, picked explicitly: the DSL `between` is an inclusive `[a, b]` tuple on ONE field; the
T-196 filter is a half-open containment over TWO expressions. Reusing `between` would make one word
mean two things across the two languages, so the engine adds `within` and keeps `eq`/`gte` from the
DSL. `DrizzleCriteria` is not reused: it compiles Drizzle column objects, the engine compiles raw,
developer-trusted SQL expressions. A date-only value is rejected because Postgres would interpret it
in the session timezone of the read-only pool, not the user's.

Postgres infers each parameter's type from the compared expression (`timestamptz`, `boolean`,
`numeric`), so no casts are added. Bind keys are `filter_<index>` (`_from`/`_to` suffixes) — unique
per filter position, word-safe for `toPositionalParams`.

### D6 — One compilation path

New `report-filter.compiler.ts`:

```ts
export interface CompiledFilters { where: string[]; having: string[]; binds: Record<string, unknown> }
export function compileReportFilters(cube: ReportCube, filters: ReportFilter[]): CompiledFilters
// id ∈ dimensions   → target { kind: 'expression', sql: dim.expression }            → where
// id ∈ cube.filters → cubeFilter.target                                              → where
// id ∈ measures     → target { kind: 'expression', sql: compileMeasureExpression() } → having
```

`buildOrderBy` moves from `ServerMode` into the builder unchanged in behavior (primary terms from
the effective sort, then the first SELECTED dimension as tie-breaker unless it is already a
primary term). With no selected dimension there is no tie-breaker — a no-dimension aggregate returns
one row, and any other cube dimension is not in `GROUP BY`, so ordering by it is a Postgres error;
with no sort either, no `ORDER BY` is emitted) and uses
`compileMeasureExpression`. `ExecuteReportService` runs: resolve cube → permissions → merge → validate
→ cardinality → tenant predicates → `compileReportFilters` → dispatch. Both `ClientMode.execute` and
`ServerMode.execute` receive the same compiled `{ where, having, orderBy, binds }` and add only
`LIMIT cap+1` or COUNT + `LIMIT/OFFSET`. `ServerMode.routeFilters` is deleted. WHERE order stays
`tenant → baseFilter → filters`.

### D7 — Measure kinds

```ts
export interface CubeAggregateMeasure {
  kind: 'aggregate';
  key: string;
  expression: string;
  tableAlias: string;
  aggregateFunction: AggregateFunction;
  unit?: string;
  display?: ColumnDisplay;
}
export interface CubeRatioMeasure {
  kind: 'ratio';
  key: string;
  numerator: string;   // key of an aggregate measure
  denominator: string; // key of an aggregate measure
  unit?: string;
  display?: ColumnDisplay;
}
export type CubeMeasure = CubeAggregateMeasure | CubeRatioMeasure;
```

`compileMeasureExpression(cube, key)` (in the builder module, exported for the compiler) is the only
place that renders a measure: aggregate → `FN(expr)`; ratio →
`(<num>)::numeric / NULLIF((<den>)::numeric, 0)`. The `::numeric` casts are load-bearing: `COUNT`
returns `bigint`, and `bigint / bigint` is integer division in Postgres. Boot validation: both keys
exist and are `aggregate` (no nested ratios — no case). The cardinality guard iterates the set of
measure keys referenced by `selection.measures` ∪ measure filters ∪ measure sort, and for a ratio
checks its two base measures (the error names the ratio). T-196's shapes:

```ts
{ kind: 'aggregate', key: 'kilos', expression: 'evt.total_weight / 1000.0', tableAlias: 'evt', aggregateFunction: 'SUM' },
{ kind: 'aggregate', key: 'hours', expression: 'evt.total_duration / 3600.0', tableAlias: 'evt', aggregateFunction: 'SUM' },
{ kind: 'ratio', key: 'kg_per_hour', numerator: 'kilos', denominator: 'hours' },
```

(`SUM(x / 1000.0)` equals `SUM(x) / 1000`; the `.0` avoids integer division.)

Alternative rejected: an arbitrary `expression` escape hatch for post-aggregate SQL. It would bypass
the cardinality guard, which reasons per base measure.

### D8 — `resultMode` in the catalog

The catalog query returns a new read-model type instead of `ReportingReport` (which is the persisted
aggregate and would carry two always-null fields on every CRUD query):

```graphql
type ReportingReportFilterDescriptor {
  id: GraphQLString!
  label: GraphQLString!
  widget: ReportingReportFilterWidgetEnum!
  operators: [ReportingReportFilterOperatorEnum!]!
}
type ReportingCatalogReport {
  id: ID!
  definitionKey: GraphQLString!
  name: GraphQLString!
  description: GraphQLString
  category: ReportingReportCategory
  owner: GraphQLString
  updateFrequency: GraphQLString
  lastRunAt: GraphQLISODateTime
  lastRowCount: GraphQLInt
  isSystem: GraphQLBoolean!
  visibility: GraphQLString
  favorites: [IamAccount]
  resultMode: ReportingReportResultModeEnum!
  filterDescriptors: [ReportingReportFilterDescriptor!]!
}
# reportingGetReportingCatalogReport(query, constraint): [ReportingCatalogReport]!
```

`resultMode` is non-null and the catalog applies no cube-registration filter: an orphan row (a
`definitionKey` with no registered cube) cannot survive a boot, see D12. `selection` leaves the
catalog wire (execution no longer needs it) and `ReportDefinition.selection` goes with it.
`favorites` keeps today's semantics to hold the scope.

Frontend: `mapSingleRow` copies `resultMode` and maps `filterDescriptors`; the viewer's existing
`report()?.resultMode` dispatch (`report-viewer.component.ts:496`) now reads real data. In the
server-mode `paginate` callback the viewer reads `binding.state().sorting` (TanStack
`SortingState`, `{ id, desc }[]`, ids = cube keys because `buildReportColumns` sets `id: meta.key`)
and the applied filters from a signal — NOT `query.order`, whose `rowId` fallback is not a cube key
and would fail whitelist validation.

### D12 — Orphan reports are deleted at their source, at boot

An orphan is a `ReportingReport` row whose `definitionKey` matches no registered cube. It is born
when a cube is removed or renamed in code. Fix it where it is born (CLAUDE.md golden rule 2): the
boot-time `ReportingSystemReportLoaderService`, which already deletes orphan SYSTEM rows, widens
branch (a) of `deleteOrphanSystemReports` to EVERY row, system and user-created:

- Query all report rows (no `isSystem` filter) for branch (a) "key not registered"; branch (b)
  (system rows of a converged, registered cube whose `name` is no longer declared) is unchanged.
- For each row: delete its favorites (`reportId = row.id`), then the row by `id` (today's delete
  matches `definitionKey + name + isSystem`, which cannot address user rows unambiguously).
- Log one line per deletion: `[SystemReportLoad] Deleted orphan report <id> (definitionKey
  "<key>", <system|user>).`
- The early `No cubes registered` return moves below the cleanup, so zero registered cubes still
  deletes every orphan; it keeps skipping only the seeding.
- The method is renamed `deleteOrphanReports` (it is no longer system-only).

Consequences: the catalog needs no registration filter and `resultMode` stays non-null — no
`?? 'client'` default anywhere (catalog handler, frontend catalog mapper, viewer): the types
require the value and a missing one fails compilation where it is introduced (golden rule 2).
The catalog's cube-permission filter no longer has a "keep the row when the cube is unregistered"
branch. A row that
still reaches execution with an unregistered key (created between a boot and a deploy) gets the
engine's existing `NotFoundException` — no extra guard, because a guard would be a second net over a
problem the boot already removes.

Alternative rejected: hiding orphans in the catalog. It turns a visible failure into a silent one —
the row stays in the database, the owner never learns the cube is gone, and the cause is never
corrected.

### D13 — One cube registry, per-BC contributions

Problem measured after implementation: `ReportEngineModule.forFeature(cubes)`
(`report-engine.module.ts:74-102`) creates a SEPARATE `AURORA_REPORT` + `ReportRegistry` +
`ExecuteReportService` per importing module. A cube registered outside the reporting `@api` module
is invisible to execute, catalog and loader — and with D12 its reports would be deleted as orphans
on every boot.

Shape:

```ts
export class ReportCubeContribution {
  constructor(readonly cubes: readonly ReportCube[]) {}
}

ReportEngineModule.forRoot(): DynamicModule
// imported ONCE, by backend/src/@api/reporting/reporting.module.ts
// imports: [DiscoveryModule]
// providers + exports: ReportRegistry, ExecuteReportService, ReportPreflightService,
//   REPORT_DB_POOL, ReportQueryBuilder, ReportTenantScoper, ClientMode, ServerMode, guard tokens

ReportEngineModule.forFeature(cubes: ReportCube[]): DynamicModule
// imported by each BC's @api module; runs validateCubeRegistration per cube (fail fast at
// module-definition time) and provides ONLY
//   { provide: ReportCubeContribution, useValue: new ReportCubeContribution(cubes) }
```

`ReportRegistry.onModuleInit()` walks `DiscoveryService.getProviders()` and keeps every wrapper whose
`instance instanceof ReportCubeContribution` (same mechanism as
`@aurora/modules/handler-registry/keyed-handler-registry.ts`), builds the union, and throws when two
cubes share a `key` (message names the key) — the per-cube checks already ran in `forFeature`.
`AURORA_REPORT` disappears: the loader injects `ReportRegistry` and reads `listAll()`, so seeding and
orphan cleanup always see the union. No `@Global()` (only `BridgesModule` is global by convention):
nothing needs the registry outside the module that imports `forRoot()`; contributions are found by
discovery, not by DI visibility.

Ordering guarantee: NestJS instantiates every provider of every module before calling any lifecycle
hook, and calls `onModuleInit` on ALL modules before `onApplicationBootstrap` on any. The registry
collects in `onModuleInit`; the loader runs from `ReportingSeeder.onApplicationBootstrap` (already
its hook); requests arrive after `listen()`. So the loader, the catalog and execute always read the
complete union. The registry does not use `onApplicationBootstrap` itself because that would race
with the seeder's hook of the same phase.

Alternative rejected: `@Global()` `AURORA_REPORT` multi-provider — breaks the global-module
convention and Nest has no native multi-provider aggregation across modules anyway.

### D14 — Cube location: `@app/<bc>/shared/cubes/`, in the BC that owns the fact table

A cube lives at `backend/src/@app/<bc>/shared/cubes/<name>.cube.ts`, exported through
`shared/cubes/index.ts` and re-exported from `shared/index.ts` (two-barrel rule of
`backend/.claude/skills/catalyst-project-structure/SKILL.md`), in the BC that owns the cube's FACT
table — even when the cube reads a single module. It is registered with `forFeature` in that BC's
own `@api` module. `accounts-by-role` (fact table `iam_account`) moves to
`@app/iam/shared/cubes/accounts-by-role.cube.ts` and is registered in `@api/iam/iam.module.ts`
(generated: a `MANUALLY MAINTAINED — re-apply after regen` header block names the import and the
`forFeature` line, HR-CODEGEN-001). Its `key` (`reporting.iam.accounts-by-role`) and system report
name stay, so its rows are not orphaned. The engine and the reporting BC keep no knowledge of any
BC's cube (HR-PORTS-001), and this move is the live proof that cross-BC contribution works.

### D9 — Dead surface

Removed: `ExecuteReportParams.params` (never read), the REST `@Body('constraint')` and the handler's
`_constraint`, `CubeDimension.timeGrains` + `TimeGrain` + `TIME_GRAIN` (barrel exports too),
`ReportCube.displayName` (no reader; the cube's one use is a comment). `blueprint/reporting/CONTEXT.md`
says "dedicated read-only `pg` pool" (was "Sequelize pool") and describes optional tenant columns.

### D10 — Migration of `accounts-by-role` and the skill

The cube gains `kind: 'aggregate'` on `total_accounts`, loses `displayName` and the `ra`/`r` tenant
entries, and keeps its system report name `Cuentas por rol` (seed identity). The skill and
`cube-authoring.md` are rewritten to the new contract (tenant rule of D1, measure kinds, declared
filters, operator table, date-range semantics, execute by id); the gotcha rows "measure filter only
`HAVING >=`", "`tenantColumns` missing → no boot" and "`timeGrains` unproven" are replaced. Then
`catalyst-update-skill-registry` regenerates `REGISTRY.md`.

### D11 — Rules and harness

Rule actions as declared in the proposal (BR-REPORT-001/002 derogated with replacements, six new
rules; BR-REPORT-003/004 kept). New code may cite the replacement rules with `@rule` after promote
(optional task). Harness: HR-PORTS-001 (engine and viewer module import no `@app`/`@api`; the only
new engine import is the `@aurorajs.dev/core-back` package), HR-FLOWS-001 (one composite execute
handler, shared visibility function), HR-CODEGEN-001 (generated files edited in place; typings
regenerated by script), HR-ACL-001 (explicit mapper, no double cast).

### Test strategy

Additional after the first gate pass: the transport mapper is tested with `toStrictEqual` and through
the real `within.assertValue` (a `toEqual` ignores `undefined` keys and hid F1); the registry is
tested with a real `TestingModule` spanning two modules; date tests never skip on the machine zone.


TDD, red → green per group. Runners:

- Backend: `pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/ src/@app/reporting/`
  (Vitest). Engine units assert generated SQL text + binds on the builder with a fake `pg.Pool`
  (existing pattern in `report-query.builder.spec.ts`); handlers use `TestingModule` fakes per
  `catalyst-backend-testing`.
- Frontend: `npx ng test --include='src/@aurora/modules/report-viewer/**/*.spec.ts' --watch=false`
  and `npx ng test --include='src/app/domains/admin/apps/reporting/**/*.spec.ts' --watch=false`
  from `frontend/`. The date-range helper test pins `TZ` behavior by constructing expectations with
  `new Date(y, m, d)` so it passes in any machine zone, plus one fixed-zone case run under
  `TZ=Europe/Madrid`.
- Every new test must fail when its logic is broken (e.g. the merge test fails if the runtime filter
  is appended instead of replacing; the ratio test fails without `NULLIF`).

## Risks / Trade-offs

- [`within` excludes events with a NULL `end_at` (in-progress): `NULL < $to` is not true] →
  documented in the skill; T-196 decides whether in-progress events count.
- [Local-midnight conversion is ambiguous only inside a DST gap at 00:00 — not the case in Spain
  (changes at 02:00/03:00)] → documented as a known limit, same stance as `au-datetime-picker`.
- [Execute by id adds one indexed row read per execution] → negligible next to the aggregate query.
- [D12 deletes user reports and their favorites when a cube disappears — a cube module dropped from
  `forFeature` by mistake erases every report of that cube on the next boot] → deliberate: the cube
  is the code-owned whitelist, a row without it is unexecutable; every deletion is logged per row so
  the operator sees it, and the fix is restoring the registration (pre-production, no backups owed).
- [Shared (system) rows never show `lastRunAt`/`lastRowCount` in the catalog] → accepted: the
  alternative leaks another tenant's usage; per-account or per-tenant caching has no case.
- [A BC that forgets `forFeature` loses its cube's reports at the next boot (D12 + D13)] → the skill
  states it; every deletion is logged per row.
- [Invalid runtime filters surface as a generic error (no 400 mapping)] → accepted; the only UI
  producer is the date-range widget, which cannot emit an invalid value.

## Migration Plan

Pre-production: no data migration. Stored `selection.filters` rows in the old `{ id, value }` shape
would fail validation at execution; the only stored row today is the seeded `Cuentas por rol`,
whose selection (`{ dimensions: ['role'], measures: ['total_accounts'] }`) carries no filters and
stays valid — the loader is find-or-create and does not need to rewrite it. A developer database
holding hand-made rows with old-shape filters fixes them through the admin CRUD or drops them. Deploy backend and frontend together
(the execute input is breaking). Rollback = revert the PR.
