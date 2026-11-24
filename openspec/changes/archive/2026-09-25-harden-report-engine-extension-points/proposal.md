## Why

Backlog task **T-195**. The report engine cannot express the first production reports (T-196:
kilos, hours and kg/h over production events, filtered by date range). It demands a tenant column
on tables that have none (`report-cube.validator.ts:21`; the whole production-planning BC declares
`hasTenant: false`), it can only compile `FN(expr)` measures (`report-query.builder.ts:234`), and the
filter layer exists on both sides but is not connected: client mode drops filters
(`execute-report.service.ts:107-110`), server mode compiles only `=` / `HAVING >=`
(`server-mode.ts:130-165`), the frontend sends a `Record` while the backend iterates an array
(`execute-report.mappers.ts:94` vs `server-mode.ts:144`), `filterDescriptors` is never populated
(`report-catalog.mappers.ts:121-150`) and stored `selection.filters`/`sort` are validated but never
applied. On top of that the execute mutation trusts a client-supplied `selection` over any cube key
(`reporting-execute-report-report.handler.ts:67`) instead of executing a stored, visible instance.

No report is in production, so every contract below changes with NO backward compatibility. The
owner's framing is explicit: extension points yes, features without a case no.

## What Changes

- **BREAKING** `tenantColumns` becomes optional per alias: an alias with an entry gets exactly
  today's predicate; an alias without an entry gets none. The empty-`dTenants` fail-closed check is
  unchanged.
- **BREAKING** Execution by report instance: the execute input carries `reportId` plus runtime-only
  `filters`, `sort`, `pagination`. The backend loads the stored `ReportingReport`, uses its
  `definitionKey` + `selection`, merges stored defaults with runtime values, and enforces the SAME
  row-visibility rule the catalog applies (a report absent from the caller's catalog cannot be
  executed). `definitionKey`, `selection` and `params` leave the input.
- **BREAKING** One typed filter contract `{ id, operator, value }` end to end (engine type renamed
  `ColumnFilter` → `ReportFilter` to end the collision with the data-table `ColumnFilter`). Real
  GraphQL input types replace the `JSON` scalars for filters, sort and pagination.
- Declared cube filters (`CubeFilter`): separate from dimensions (never enter `GROUP BY`), each with
  a SQL target, allowed operators, widget and label. The catalog exposes `filterDescriptors` derived
  from the cube, so the existing filter bar renders.
- Operator registry using the Aurora Query DSL vocabulary (`WHERE_OPERATOR`), one entry per operator
  (value validation + parametrized SQL). Ships ONLY `eq` (dimension filters), `gte` (measure filters)
  and `within` (half-open interval containment over two expressions, the T-196 date filter).
- One compilation path in both result modes: filters → `WHERE` (dimensions, declared filters) or
  `HAVING` (measures); the effective sort → `ORDER BY` in both modes. `resultMode` decides only
  pagination vs row cap.
- **BREAKING** Measures become a discriminated union: `kind: 'aggregate'` (today's `FN(expr)`) |
  `kind: 'ratio'` (`numerator / NULLIF(denominator, 0)` over aggregate measure keys), validated at
  boot and through the cardinality guard via its base measures.
- **BREAKING** Orphan reports are deleted at their source: at boot the system-report loader deletes
  EVERY report row — system and user-created — whose `definitionKey` has no registered cube, with
  its favorites, logging each deletion. The catalog applies no cube-registration filter.
- **BREAKING** One cube registry with per-BC contributions: `ReportEngineModule.forRoot()` is imported
  once (reporting `@api` module) and owns the registry, execution service, pool and preflight; each
  BC contributes cubes with `ReportEngineModule.forFeature([cubes])`, collected at boot by discovery.
  Cube keys are unique across all BCs. `AURORA_REPORT` is removed.
- **BREAKING** Cubes live in `@app/<bc>/shared/cubes/` of the BC that owns the fact table and are
  registered in that BC's `@api` module; `accounts-by-role` moves to `@app/iam/shared/cubes/` and is
  registered by the iam module (same key, rows kept).
- Shared report rows (`tenantId` null, e.g. system reports) receive no execution cache
  (`lastRunAt`/`lastRowCount`): writing it would expose one tenant's usage to another.
- `resultMode` travels in the catalog GraphQL type; the viewer dispatches on it and, in server mode,
  forwards TanStack's sort and the applied filters on every page/sort change.
- The date-range widget converts each picked day into an instant in the user's timezone
  (`from` = local start of day, `to` = local start of the NEXT day).
- **BREAKING** Dead surface removed: `ExecuteReportParams.params`, the REST `constraint` on execute,
  `CubeDimension.timeGrains` (+ `TimeGrain`/`TIME_GRAIN`), `ReportCube.displayName`. The filter-form
  `text`/`select` branches are removed with them (no descriptor can produce them).
- `accounts-by-role` migrated to the new shapes; `blueprint/reporting/CONTEXT.md` corrected (raw `pg`
  pool, not Sequelize); `catalyst-report-creator` skill + `references/cube-authoring.md` rewritten to
  the new contract, followed by a skill-registry regeneration.

**Allowed new artifacts** (explicit owner consent, Architectural Artifact Gate): the `CubeFilter`
convention, the filter operator registry, the measure-kind union, execute-by-instance, the
`forRoot`/`forFeature` single-registry contribution pattern, and the `@app/<bc>/shared/cubes/`
location convention. Everything
else in this change fills an existing shape.

**Out of scope**: T-196's cube and its three system reports, net kg/h, any operator beyond
`eq`/`gte`/`within`, time grains, subtotals, drill-down, pivot, scheduling, charts, caching, a report
editor, mapping engine validation errors to HTTP 400 with i18n messages.

## Capabilities

### New Capabilities

None — every behavior lands in an existing reporting capability.

### Modified Capabilities

- `report-engine`: cube model (optional tenant columns, declared filters, measure kinds), selection
  validation (operators and values), the `executeReport` contract (runtime params merged over stored
  defaults), one filter/sort compilation path for both result modes, the operator registry, ratio
  measures, and the read-only pool description.
- `report-catalog`: execution by report instance with catalog-visibility enforcement, catalog rows
  carrying `resultMode` and `filterDescriptors`, execution-cache update by report id.
- `report-viewer`: mode dispatch on the catalog `resultMode`, server-mode sort/filter forwarding, a
  filter bar driven by catalog descriptors with local-timezone date-range conversion, re-execution on
  Apply in both modes.

## Business rules affected

### Existentes

- deroga BR-REPORT-001 — `tenantColumns` deja de ser obligatorio por alias; un alias sin entrada no recibe predicado. La sustituye la primera regla de `Nuevas`.
- deroga BR-REPORT-002 — la whitelist de filtros incluye ahora los filtros declarados del cubo y valida operador y valor por el registro de operadores; el orden por dimensión exige que esté seleccionada. La sustituye la segunda regla de `Nuevas`.
- mantiene BR-REPORT-003 — el cap duro de filas no cambia; ahora los filtros y el orden se aplican en SQL antes del cap.
- mantiene BR-REPORT-004 — todo cubo sigue declarando al menos un `systemReport`; sus selecciones se validan en el arranque con las nuevas reglas de filtros.

### Nuevas

- BR-REPORT en `reporting/report` — El motor añade el predicado de tenant solo a los alias que declaran entrada en `tenantColumns`, y falla cerrado ante una cuenta ausente o con `dTenants` vacío (sustituye a BR-REPORT-001).
- BR-REPORT en `reporting/report` — La selección efectiva solo es válida si cada dimensión, medida, filtro y orden existe en la whitelist del cubo y cada filtro usa un operador permitido para su destino con un valor válido para ese operador (sustituye a BR-REPORT-002).
- BR-REPORT en `reporting/report` — Un informe se ejecuta por id de instancia; el backend carga su `definitionKey` y `selection` y rechaza como no encontrado cualquier informe que la cuenta no vería en el catálogo.
- BR-REPORT en `reporting/report` — Los filtros se compilan igual en modo client y server (WHERE para dimensiones y filtros declarados, HAVING para medidas) y los filtros y el orden guardados siempre se aplican, combinados con los de ejecución.
- BR-REPORT en `reporting/report` — En cada arranque se borra toda fila de informe (de sistema o de usuario) cuyo `definitionKey` no corresponde a ningún cubo registrado, junto con sus favoritos, registrando en el log cada borrado.
- BR-REPORT en `reporting/report` — Un cubo solo es descubrible si su BC lo contribuye con `ReportEngineModule.forFeature`; el registro único reúne todas las contribuciones en el arranque y rechaza dos cubos con la misma `key` aunque vengan de BCs distintos.
- BR-REPORT en `reporting/report` — Una fila de informe compartida (`tenantId` nulo, como los informes de sistema) nunca recibe la caché de ejecución (`lastRunAt`, `lastRowCount`), para no exponer el uso de un tenant a otro.
- BR-REPORT en `reporting/report` — Una medida `ratio` compila `numerador / NULLIF(denominador, 0)` sobre dos medidas `aggregate` y se valida contra el guard de cardinalidad a través de sus medidas base.

> Los identificadores definitivos los asigna `/business-rules:promote` tras `/opsx:archive`,
> creando el scaffold en `blueprint/reporting/business-rules/report.md` con estado `proposed`.

## Harness rules applicable

- **HR-PORTS-001 — COMPLY**. Cubes are contributed by each BC (`forFeature` in its own `@api` module) and collected by `DiscoveryService` into the single `@aurora` registry — no `@Global()` module (project convention: only `BridgesModule` is global), no `@aurora → @app` import. The engine (`backend/src/@aurora/modules/report-engine/`) and the viewer
  module (`frontend/src/@aurora/modules/report-viewer/`) import nothing from `@app`/`@api`; the
  operator vocabulary comes from the `@aurorajs.dev/core-back` package.
- **HR-FLOWS-001 — COMPLY**. Execute stays one composite handler (`ReportingExecuteReportReportHandler`)
  shared by the GraphQL resolver and the REST controller; the visibility rule is extracted to a shared
  function reused by the catalog and execute handlers instead of being duplicated.
- **HR-CODEGEN-001 — COMPLY**. Generated files (`reporting-report.graphql`, the execute resolver and
  controller, both hand-applied handlers, `reporting.module.ts`, `iam.module.ts`) are edited directly, each with a MANUALLY MAINTAINED header block; `@api/graphql.ts`
  and `frontend/src/app/aurora.types.ts` are regenerated with their `graphql:types` scripts, never
  hand-edited.
- **HR-ACL-001 — COMPLY**. The transport input is mapped onto engine types in one explicit function; the handlers type the report row with the canonical `ReportingReport` from `@api/graphql` (no `as any`), narrowing only the `JSON` `selection` field with a local assertion;
  no `as unknown as` double cast.
- **HR-BARRELS-004 — COMPLY** (informational). New engine files are exported through the
  report-engine barrel and consumed via `@aurora/modules/index.js`; the new shared function is exported
  through its module sub-barrel.
- **HR-BARRELS-002 — COMPLY**. No `@bridges/` code is touched or created.
- **HR-PERSISTENCE-001 — COMPLY**. The execution-cache write keeps using the existing update-by-id
  service; no new delta computation is written.

## Impact

- **Backend engine** (`backend/src/@aurora/modules/report-engine/`): types, cube validator, selection
  validator, cardinality guard, query builder, both result modes, `ExecuteReportService`, barrel; new
  files for the operator registry, the filter compiler and the selection merge.
- **Backend reporting BC**: execute handler (by id + visibility), catalog handler (shared visibility
  function, `resultMode`, `filterDescriptors`), execution-cache handler (by id), system-report loader
  (orphan cleanup widened to user rows),
  `accounts-by-role.cube.ts`, `reporting.module.ts` DI bindings, `reporting-report.graphql`, execute
  resolver/controller, regenerated `@api/graphql.ts`.
- **Frontend**: `@aurora/modules/report-viewer` types, filter form, fetch adapter, new date-range
  helper; reporting catalog documents/mappers/fetcher and the viewer component; regenerated
  `aurora.types.ts`.
- **Backend iam BC**: `@app/iam/shared/cubes/` (new, holds `accounts-by-role`) and the
  `forFeature` registration in the generated `@api/iam/iam.module.ts`.
- **Docs/harness**: `blueprint/reporting/CONTEXT.md`, `catalyst-report-creator` SKILL.md and
  `references/cube-authoring.md`, `backend/.claude/skills/catalyst-project-structure/SKILL.md`
  (placement map), `.claude/skills/REGISTRY.md` (regenerated).
- **Security surface**: the execute endpoint's authorization changes (row visibility on execute,
  removal of client-supplied selection) and raw SQL compilation of user-supplied filter values — a
  `/security-review` gate applies.
- **Unblocks** T-196 (production-planning cube with three system reports).
