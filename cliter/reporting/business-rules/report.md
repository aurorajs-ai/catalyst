---
bounded_contexts:
  - reporting
aggregates:
  - reporting/report
last_updated: 2026-07-02
keywords:
  - tenant scoping
  - scoping por tenant
  - dTenants
  - whitelist de cubo
  - cube whitelist
  - selección
  - selection
  - modo cliente
  - client mode
  - cap de filas
  - row cap
  - resultado demasiado amplio
  - report engine
  - motor de reportes
  - ejecución de reporte
  - Report
paths:
  - backend/src/@aurora/modules/report-engine/**
  - backend/src/@app/reporting/report/**
  - backend/src/@api/reporting/report/**
  - cliter/reporting/report.aurora.yaml
---

# Reglas de Report

---

## BR-REPORT-001 — El motor SIEMPRE scopea por tenant en cada tabla del cubo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-02-add-reporting-subsystem/proposal.md`                |

### Enunciado

Toda ejecución del motor de reportes añade un predicado de tenant derivado de `account.dTenants` para **cada tabla referenciada por el cubo** (tabla primaria + cada join). Una columna de tenant escalar (`isArray: false`) genera `col = ANY($bind)`; una columna array (`isArray: true`) genera el operador de solapamiento `col && $bind` (usa el índice GIN); si la columna está declarada `nullable: true` (escalar o array), el predicado se envuelve en `(col IS NULL OR ...)` para que las filas globales (sin tenant asignado) también sean visibles. Un cubo que no declare `tenantColumns` para alguna tabla referenciada es rechazado como no-ejecutable en el momento del registro del módulo (`ReportEngineModule`), antes de que se pueda construir ningún SQL. Una cuenta ausente o con `dTenants` vacío falla cerrado (`UnauthorizedException`) antes de construir cualquier predicado.

### Casos exhaustivos

| # | Declaración `tenantColumns` | Predicado generado                          | Resultado                                                          |
| - | ---------------------------- | -------------------------------------------- | -------------------------------------------------------------------- |
| 1 | `isArray: false, nullable: false` | `col = ANY($bind)`                      | Solo filas cuyo tenant escalar esté en `dTenants`                    |
| 2 | `isArray: false, nullable: true`  | `(col IS NULL OR col = ANY($bind))`     | Filas del tenant + filas globales (`col IS NULL`)                    |
| 3 | `isArray: true, nullable: false`  | `col && $bind`                          | Solo filas cuyo array de tenants solapa con `dTenants`                |
| 4 | `isArray: true, nullable: true`   | `(col IS NULL OR col && $bind)`         | Filas del tenant + filas globales (`col IS NULL`)                    |
| 5 | Cubo con tabla primaria + N joins, todos con `tenantColumns` | N predicados, uno por alias de tabla, AND-combinados por el builder | Ninguna tabla del cubo escapa al scoping |
| 6 | `account` ausente/`null`         | —                                            | `UnauthorizedException` (401) antes de construir SQL                  |
| 7 | `account.dTenants` vacío (`[]`)  | —                                            | `UnauthorizedException` (403) antes de construir SQL                  |
| 8 | Cubo sin entrada `tenantColumns` para algún alias (primario o join) | — | `Error` en el registro del módulo (`validateCubeRegistration`), nombrando el alias faltante; el cubo queda no-ejecutable |

### Implementa

- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:34` — `buildPredicates()`: itera `cube.tenantColumns` (una entrada por alias de tabla) y genera un predicado + bind por cada una.
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:55` — `assertAuthenticated()`: lanza `UnauthorizedException` (401) si `account` es `null`/`undefined`.
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:64` — mismo guard: lanza `UnauthorizedException` (403) si `account.dTenants` está vacío.
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:78-99` — `buildPredicate()` rama escalar: `col = ANY($bindKey)`, envuelto en `(col IS NULL OR ...)` si `nullable`.
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:101-114` — `buildPredicate()` rama array: `col && $bindKey`, envuelto en `(col IS NULL OR ...)` si `nullable`.
- `backend/src/@aurora/modules/report-engine/report-cube.validator.ts:15` — `validateCubeRegistration()`: recorre tabla primaria + joins y lanza `Error` nombrando el primer alias sin `tenantColumns`.
- `backend/src/@aurora/modules/report-engine/report-engine.module.ts:55` — invoca `validateCubeRegistration(cube)` por cada cubo registrado, en tiempo de construcción del módulo (antes de exponer el motor).

### Tests

- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'returns a WHERE predicate using = ANY(:bind) for isArray=false columns'`
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'returns a WHERE predicate using && for isArray=true columns'`
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'includes IS NULL OR in the predicate for a scalar column declared nullable:true'`
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'does NOT include IS NULL OR for a scalar column declared nullable:false (unchanged fail-closed behavior)'`
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'returns one predicate per table (primary + each join) in a two-table cube'`
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'throws UnauthorizedException when account is null'`
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'throws UnauthorizedException when dTenants is empty (empty tenant set means no access)'`
- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:'throws naming the missing joined table alias when it has no tenantColumns entry'`
- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:'throws naming the missing primary table alias when it has no tenantColumns entry'`

### Reglas relacionadas

- **BR-REPORT-002** — complementaria: además del scoping por tenant, la `selection` debe validarse contra la whitelist del cubo antes de construir SQL.

---

## BR-REPORT-002 — La selección solo es válida contra la whitelist del cubo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-02-add-reporting-subsystem/proposal.md`                |

### Enunciado

La `selection` de un reporte (`dimensions`, `measures`, `filters`, `sort`) solo es válida si **cada identificador referenciado existe en la whitelist del cubo**: `dimensions` debe estar en `cube.dimensions`, `measures` en `cube.measures`, y los `id` de `filters`/`sort` en la unión de ambos (dimensiones o medidas). Cualquier identificador fuera de la whitelist invalida la ejecución **antes** de construir el SQL, lanzando un `SelectionValidationError` que nombra el tipo de campo y el identificador ofensor.

### Casos exhaustivos

| # | Campo de `selection` | Condición                                                    | Resultado                                                                 |
| - | --------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1 | `dimensions[i]`        | id presente en `cube.dimensions`                              | Válido; continúa la validación                                                |
| 2 | `dimensions[i]`        | id ausente en `cube.dimensions`                                | `SelectionValidationError('dimension', id)` antes de construir SQL           |
| 3 | `measures[i]`          | id ausente en `cube.measures`                                  | `SelectionValidationError('measure', id)` antes de construir SQL             |
| 4 | `filters[i].id`        | id ausente tanto en `dimensions` como en `measures`             | `SelectionValidationError('filter', id)` antes de construir SQL              |
| 5 | `sort[i].id`           | id ausente tanto en `dimensions` como en `measures`             | `SelectionValidationError('sort', id)` antes de construir SQL                |
| 6 | `dimensions: []`, `measures: []` | selección vacía (reportes solo-COUNT)                 | No lanza; validación pasa (no hay ids que verificar)                          |
| 7 | Todos los campos (`dimensions`, `measures`, `filters`, `sort`) | cada id presente en la whitelist del cubo | No lanza; la ejecución continúa hacia la construcción del SQL                |

### Implementa

- `backend/src/@aurora/modules/report-engine/report-selection.validator.ts:13` — `validateReportSelection()`: construye `dimensionKeys`/`measureKeys`/`allColumnKeys` (unión) a partir del cubo.
- `backend/src/@aurora/modules/report-engine/report-selection.validator.ts:18-22` — loop de `dimensions`: valida contra `dimensionKeys`.
- `backend/src/@aurora/modules/report-engine/report-selection.validator.ts:24-28` — loop de `measures`: valida contra `measureKeys`.
- `backend/src/@aurora/modules/report-engine/report-selection.validator.ts:30-36` — loop de `filters`: valida `filter.id` contra `allColumnKeys` (dimensiones ∪ medidas).
- `backend/src/@aurora/modules/report-engine/report-selection.validator.ts:38-44` — loop de `sort`: valida `sortItem.id` contra `allColumnKeys`.
- `backend/src/@aurora/modules/report-engine/report-selection.validator.ts:48-64` — clase `SelectionValidationError`: mensaje nombrando cubo, tipo de campo, id ofensor y lista de ids permitidos.

### Tests

- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the offending dimension field'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the offending measure field'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the offending filter field when it is neither a dimension nor a measure'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the offending sort field'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'does not throw when every dimension, measure, filter, and sort field is in the cube whitelist'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'does not throw for an empty dimensions / measures selection (used for COUNT-only reports)'`

### Reglas relacionadas

- **BR-REPORT-001** — complementaria: el scoping por tenant y la validación de whitelist son dos guardas independientes que corren antes de construir SQL.

---

## BR-REPORT-003 — El resultado de un reporte en modo cliente tiene un cap duro de filas

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-02-add-reporting-subsystem/proposal.md`                |

### Enunciado

En modo de resultado `client`, el motor ejecuta una única consulta con `LIMIT cap+1` para detectar desbordamiento sin traer todas las filas. Si `rows.length > cap`, devuelve el sentinel `{ tooLarge: true, columns: [], rows: [], meta: { total: null } }` **sin datos parciales**: el usuario debe filtrar o agrupar más, no recibe una porción del resultado. El `cap` es configuración de servidor (`REPORT_CLIENT_ROW_CAP`, por defecto `50000`) y nunca es influenciable por el cliente: la paginación recibida en la petición se ignora por completo en modo `client` (siempre se ejecuta una única query con `limit = cap + 1`, nunca `pageSize`).

### Casos exhaustivos

| # | `rows.length` devuelto por el builder (con `limit = cap+1`) | Input de paginación | Resultado                                                                     |
| - | ------------------------------------------------------------ | --------------------- | -------------------------------------------------------------------------------- |
| 1 | `<= cap` (incluyendo exactamente `cap`, caso límite)          | ignorado              | Resultado completo: `{ columns, rows, meta: { total: null, mode: 'client' } }`   |
| 2 | `> cap` (es decir, `cap+1`, el máximo que puede devolver la query) | ignorado         | Sentinel `tooLarge`: `{ tooLarge: true, columns: [], rows: [], meta: { total: null } }`, sin datos parciales |
| 3 | cualquiera                                                    | `pagination` presente en el input | Se ignora; se ejecuta una única query completa con `limit = cap + 1`, nunca `pageSize` |
| 4 | —                                                              | —                      | Sin `cap` configurado explícitamente, se usa `parseInt(process.env['REPORT_CLIENT_ROW_CAP'] ?? '50000', 10)` |
| 5 | —                                                              | —                      | Con `cap` configurado (constructor/test), se usa el valor inyectado en vez del default |

### Implementa

- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.ts:50-53` — constructor: `this.cap = config?.cap ?? parseInt(process.env['REPORT_CLIENT_ROW_CAP'] ?? '50000', 10)`.
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.ts:63` — `overflowLimit = this.cap + 1`, usado como límite real de la query.
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.ts:65-69` — `builder.buildAndExecute(...)` recibe `limit: overflowLimit`; el comentario inline documenta que la paginación NO se reenvía.
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.ts:71-73` — `if (builderResult.rows.length > this.cap) return this.tooLargeSentinel();`.
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.ts:75-82` — rama normal: devuelve `columns`, `rows`, `meta: { total: null, mode: 'client' }`.
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.ts:85-92` — `tooLargeSentinel()`: `columns: []`, `rows: []`, sin datos parciales.

### Tests

- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.spec.ts:'returns full row set and no tooLarge flag when row count is below the cap'`
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.spec.ts:'returns full row set when row count equals cap exactly (boundary: not over)'`
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.spec.ts:'returns tooLarge sentinel when row count exceeds the cap'`
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.spec.ts:'does not include any partial row data in the tooLarge result'`
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.spec.ts:'executes a single full query regardless of pagination input'`
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.spec.ts:'passes limit = cap+1 to the builder (overflow detection), not pageSize'`
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.spec.ts:'uses a custom cap value when provided'`
- `backend/src/@aurora/modules/report-engine/result-modes/client-mode.spec.ts:'uses the default cap of 50000 when no cap is specified'`

### Reglas relacionadas

- **BR-REPORT-001** — el cap protege memoria/DoS de forma independiente al scoping por tenant; ambas guardas corren en el mismo pipeline de ejecución.

---

## BR-REPORT-004 — Todo cubo registrado DEBE declarar al menos un `systemReport`

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-02-make-system-reports-declarative/proposal.md`                |

### Enunciado

Todo `ReportCube` registrado DEBE declarar al menos un `systemReport` (≥1). El registro del
cubo (`validateCubeRegistration` → `validateSystemReports`) **lanza y falla el arranque** si
`systemReports` está ausente o vacío — la misma puerta de registro que exige `tenantColumns`
(BR-REPORT-001). Se eliminó el reporte de sistema mínimo auto-generado (`dimensions[0]` +
`measures[0]`): como el catálogo lista **filas** de `reporting_report` y no cubos, la
descubribilidad de un cubo se garantiza mediante instancias **declaradas por el autor del
cubo**, nunca fabricadas en runtime.

### Casos exhaustivos

| #   | Declaración `systemReports` en el cubo                        | Resultado                                                                                  |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1   | Ausente (`undefined`)                                          | `throw` en el registro del cubo → la app no arranca                                         |
| 2   | `[]` (array vacío)                                             | `throw` en el registro del cubo → la app no arranca                                         |
| 3   | ≥1 entrada válida                                              | Pasa; el loader siembra cada instancia (find-or-create por `{ definitionKey, name, isSystem }`) |
| 4   | Entrada con selección fuera de whitelist o que viola cardinalidad | `throw` por BR-REPORT-002 (validación por instancia, previa a la siembra)                    |

### Implementa

- `backend/src/@aurora/modules/report-engine/report-cube.validator.ts:48-55` — `validateSystemReports` lanza si `systemReports` está ausente o vacío; el mensaje cita `BR-REPORT: system-report-required`.
- `backend/src/@aurora/modules/report-engine/report-cube.types.ts:303` — `ReportCube.systemReports` es un campo **requerido** (no opcional): backstop en tiempo de compilación.
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.ts` — siembra las instancias declaradas y reconcilia huérfanos; ya no existe la rama de fallback mínimo.

### Tests

- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:192` — «throws naming the cube and citing BR-REPORT when systemReports is omitted».
- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:204` — «throws citing BR-REPORT when systemReports is an empty array».
- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:213` — «does not throw when the cube declares at least one systemReports entry».

