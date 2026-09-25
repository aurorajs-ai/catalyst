---
bounded_contexts:
  - reporting
aggregates:
  - reporting/report
last_updated: 2026-09-25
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
  - ejecución por instancia
  - execute by instance
  - reportId
  - definitionKey
  - visibilidad de informe
  - report visibility
  - operador de filtro
  - filter operator
  - filtro declarado
  - declared filter
  - within
  - dateRange
  - merge de selección
  - selection merge
  - registro único de cubos
  - single cube registry
  - forFeature
  - forRoot
  - cubo huérfano
  - orphan report
  - caché de ejecución
  - execution cache
  - lastRunAt
  - lastRowCount
  - medida ratio
  - ratio measure
  - NULLIF
  - cardinalidad
  - cardinality guard
paths:
  - backend/src/@aurora/modules/report-engine/**
  - backend/src/@app/reporting/report/**
  - backend/src/@app/reporting/shared/**
  - backend/src/@app/reporting/report-favorite/**
  - backend/src/@app/iam/shared/cubes/**
  - backend/src/@api/reporting/report/**
  - backend/src/@api/iam/iam.module.ts
  - cliter/reporting/report.aurora.yaml
---

# Reglas de Report

---

## BR-REPORT-001 — El motor SIEMPRE scopea por tenant en cada tabla del cubo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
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

### Derogación

Derogada el 2026-09-25 a partir del cambio archivado `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-REPORT-002 — La selección solo es válida contra la whitelist del cubo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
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

### Derogación

Derogada el 2026-09-25 a partir del cambio archivado `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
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

---

## BR-REPORT-005 — El motor añade el predicado de tenant solo a los alias que declaran entrada en `tenantColumns`, y falla cerrado ante una cuenta ausente o con `dTenants` vacío (sustituye a BR-REPORT-001).

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/proposal.md`                |

### Enunciado

El motor genera un predicado de scoping por tenant únicamente para los alias de tabla que el cubo declara explícitamente en `tenantColumns` (clave = alias, valor = columna + `isArray` + `nullable`); un alias ausente del mapa no recibe predicado alguno, y el registro del cubo ya no exige una entrada por cada alias (a diferencia de BR-REPORT-001, que sí la exigía). Independientemente de cuántas entradas declare el cubo — incluido un mapa vacío `{}` — una cuenta ausente o con `dTenants` vacío sigue fallando cerrado (401/403) antes de construir cualquier SQL.

### Casos exhaustivos

| # | Declaración `tenantColumns` del cubo | Resultado |
| - | -------------------------------------- | --------- |
| 1 | `{}` (ningún alias declarado)           | Ningún predicado de tenant; la ejecución continúa igual (no hay guarda de registro que lo impida) |
| 2 | Solo el alias primario declarado, con uno o más joins sin entrada | Un único predicado, sobre la tabla primaria — ya cubre las filas producidas por los joins |
| 3 | Cada alias (primario + cada join) con su propia entrada | Un predicado por alias, todos combinados con `AND` |
| 4 | `account` ausente o `null`, cualquier `tenantColumns` (incluido `{}`) | `UnauthorizedException` (401) antes de construir SQL |
| 5 | `account.dTenants` vacío (`[]`), cualquier `tenantColumns` (incluido `{}`) | `UnauthorizedException` (403) antes de construir SQL |

### Implementa

- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:43-51` — `buildPredicates()`: itera `Object.entries(cube.tenantColumns)`, un predicado por entrada DECLARADA — un alias sin entrada no genera nada.
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:58-75` — `assertAuthenticated()`: 401 si no hay cuenta, 403 si `dTenants` está vacío, siempre antes de construir el predicado.
- `backend/src/@aurora/modules/report-engine/report-cube.validator.ts:22-27` — `validateCubeRegistration()` ya no incluye ningún chequeo por alias de `tenantColumns` (el bucle que lo exigía en BR-REPORT-001 fue eliminado; solo quedan unicidad de claves, medidas `ratio`, filtros declarados y `systemReports`).
- `backend/src/@aurora/modules/report-engine/execute-report.service.ts:105-109` — Paso 5 del pipeline: llama a `tenantScoper.buildPredicates()` incondicionalmente, sea cual sea el tamaño de `tenantColumns`.

### Tests

- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'returns one predicate per table (primary + each join) in a two-table cube'`
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'(D1) primary + two joins with ONE tenantColumns entry emits exactly one predicate'`
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'throws UnauthorizedException when account is null'`
- `backend/src/@aurora/modules/report-engine/report-tenant.scoper.spec.ts:'throws UnauthorizedException when dTenants is empty (empty tenant set means no access)'`
- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:'does not throw for a cube declared with tenantColumns: {}'`
- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:'does not throw when only the primary table alias has a tenantColumns entry'`
- `backend/src/@aurora/modules/report-engine/execute-report.service.spec.ts:'tenantColumns: {} with non-empty dTenants executes with no tenant predicate'`
- `backend/src/@aurora/modules/report-engine/execute-report.service.spec.ts:'empty dTenants still throws before dispatching to either result mode'`

### Reglas relacionadas

- **BR-REPORT-006** — corre en el mismo pipeline de `ExecuteReportService`, justo después del scoping por tenant.
- **BR-REPORT-010** — el registro único de cubos sigue exigiendo unicidad de `key` entre BCs; ya no exige nada sobre `tenantColumns`.

---

## BR-REPORT-006 — La selección efectiva solo es válida si cada dimensión, medida, filtro y orden existe en la whitelist del cubo y cada filtro usa un operador permitido para su destino con un valor válido para ese operador (sustituye a BR-REPORT-002).

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/proposal.md`                |

### Enunciado

La `selection` efectiva de un reporte (tras la fusión de valores almacenados y de ejecución — BR-REPORT-008) solo es válida si cada `dimensions[i]` existe en `cube.dimensions`, cada `measures[i]` en `cube.measures`, y cada `filters[i].id`/`sort[i].id` resuelve contra la unión de dimensiones, medidas y filtros declarados del cubo (`cube.filters`). Además, cada filtro debe usar un operador permitido para el tipo de campo al que apunta — `eq` para una dimensión, `gte` para una medida, uno de los `operators` declarados para un filtro del cubo — y un valor que satisface el contrato de ese operador, verificado por el registro de operadores (`REPORT_FILTER_OPERATORS`). Cualquier violación lanza antes de construir SQL.

### Casos exhaustivos

| # | Campo / condición | Resultado |
| - | ------------------ | --------- |
| 1 | `dimensions[i]` ausente en `cube.dimensions` | `SelectionValidationError('dimension', id)` |
| 2 | `measures[i]` ausente en `cube.measures` | `SelectionValidationError('measure', id)` |
| 3 | `filters[i].id` ausente en dimensiones ∪ medidas ∪ filtros declarados | `SelectionValidationError('filter', id)` |
| 4 | Filtro sobre una dimensión con operador distinto de `eq` (p. ej. `gte`) | `Error` — operador no permitido para ese destino |
| 5 | Filtro sobre una medida con operador distinto de `gte` (p. ej. `eq`) | `Error` — operador no permitido para ese destino |
| 6 | Filtro sobre un filtro declarado del cubo con un operador fuera de su lista `operators` | `Error` — operador no permitido para ese destino |
| 7 | Filtro `within` cuyo `from` es una fecha sin componente de hora | `Error`, delegado al `assertValue` del operador `within` |
| 8 | Dos filtros con el mismo `id` en la misma lista `filters` | `Error` — id de filtro duplicado |
| 9 | `sort[i].id` es una dimensión NO incluida en `selection.dimensions` | `SelectionValidationError('sort', id)` |
| 10 | `sort[i].id` es una clave de medida | Válido, independientemente de `selection.dimensions` |
| 11 | `dimensions: []`, `measures: []` (reportes solo-`COUNT`) | Válido; no hay ids que verificar |
| 12 | Cada dimensión, medida, filtro y orden dentro de la whitelist, con operador y valor válidos | Válido; la ejecución continúa hacia la compilación SQL (BR-REPORT-008) |

### Implementa

- `backend/src/@aurora/modules/report-engine/report-selection.validator.ts:24-58` — `validateReportSelection()`: valida dimensiones, medidas, filtros y orden contra la whitelist del cubo.
- `backend/src/@aurora/modules/report-engine/report-selection.validator.ts:60-97` — `validateFilters()`: resuelve cada `filter.id` contra dimensión/medida/filtro declarado y delega en `REPORT_FILTER_OPERATORS[filter.operator].assertValue()`.
- `backend/src/@aurora/modules/report-engine/report-selection.validator.ts:99-112` — `assertOperatorAllowed()`: rechaza un operador fuera de la lista permitida para el tipo de destino.
- `backend/src/@aurora/modules/report-engine/report-filter-operators.ts:135-139` — `REPORT_FILTER_OPERATORS`: registro con una entrada por operador (`eq`, `gte`, `within`).
- `backend/src/@aurora/modules/report-engine/report-filter-operators.ts:142-145` — `DIMENSION_FILTER_OPERATORS = ['eq']`, `MEASURE_FILTER_OPERATORS = ['gte']`.

### Tests

- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the offending dimension field'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the offending measure field'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the offending filter field when it is neither a dimension, a measure, nor a declared filter'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the offending sort field'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the filter id and the operator when a dimension filter uses gte'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws when a measure filter uses eq'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws when a declared filter uses an operator outside its declared list'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the filter id when a within filter carries a date-only from'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the duplicated id'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'throws naming the sort id when the dimension is not in selection.dimensions'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'does not throw when the sort id is a measure key regardless of selection.measures'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'does not throw for an empty dimensions / measures selection (used for COUNT-only reports)'`
- `backend/src/@aurora/modules/report-engine/report-selection.validator.spec.ts:'does not throw when every dimension, measure, filter, and sort field is in the cube whitelist'`

### Reglas relacionadas

- **BR-REPORT-002** — derogada; esta regla la sustituye añadiendo la validación de operador/valor por filtro.
- **BR-REPORT-005** — corre en el mismo pipeline de `ExecuteReportService`, antes de esta validación.
- **BR-REPORT-008** — la selección que aquí se valida es la EFECTIVA, resultado del merge de valores almacenados y de ejecución.
- **BR-REPORT-012** — una medida `ratio` pasa por esta misma whitelist como cualquier otra medida.

---

## BR-REPORT-007 — Un informe se ejecuta por id de instancia; el backend carga su `definitionKey` y `selection` y rechaza como no encontrado cualquier informe que la cuenta no vería en el catálogo.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/proposal.md`                |

### Enunciado

`executeReport` recibe un `reportId` — nunca un `definitionKey` ni una `selection` suministrados por el cliente. El handler carga la fila almacenada, aplica sobre ella la MISMA regla de visibilidad que usa el catálogo (`reportingIsReportVisible`: `tenantId` nulo o incluido en `dTenants`, y `isSystem` o propietario) y, si la cuenta no la vería en su catálogo, responde con el MISMO `NotFoundException` que una fila inexistente — sin oráculo de existencia. Solo entonces delega en el motor con el `definitionKey` y la `selection` propios de la fila.

### Casos exhaustivos

| # | Estado del `reportId` recibido | Resultado |
| - | -------------------------------- | --------- |
| 1 | Cuenta autenticada ausente (`currentAccount` no presente) | `UnauthorizedException`, sin buscar la fila |
| 2 | La fila no existe | `NotFoundException` (mensaje genérico), sin llamar al motor |
| 3 | La fila existe pero `tenantId` no está en `account.dTenants` | El MISMO `NotFoundException` que el caso 2, sin llamar al motor |
| 4 | La fila existe, `isSystem: false` y `accountId` distinto de la cuenta | El MISMO `NotFoundException` que el caso 2, sin llamar al motor |
| 5 | La fila es visible (tenant correcto y, `isSystem` o propietaria) | Se ejecuta con el `definitionKey` y la `selection` propios de la fila, fusionados con los parámetros de ejecución |
| 6 | Fila visible | El motor recibe `account.dPermissions.all` como su argumento `permissions` |

### Implementa

- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.ts:72-100` — `main()`: guarda de cuenta, carga por id, chequeo de visibilidad con el mismo mensaje de error.
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.ts:39-41` — `REPORT_NOT_FOUND_MESSAGE`: constante compartida entre "no existe" y "no visible".
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.ts:105-117` — delega en `ExecuteReportService.executeReport()` con `report.definitionKey` y `report.selection` propios de la fila.
- `backend/src/@app/reporting/report/shared/functions/reporting-is-report-visible.function.ts:23-31` — `reportingIsReportVisible()`: `tenantOk && ownershipOk`, compartida por catálogo y ejecución.
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report.mapper.ts:51-69` — `toExecuteReportInput()`: mapea el input de transporte (`ReportingExecuteReportInput`) al `ExecuteReportInput` del handler, en una única función compartida por REST y GraphQL.

### Tests

- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'executes a visible report with its stored definitionKey + selection and the runtime params'`
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'throws NotFoundException when the report id matches no row, without calling the engine'`
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'throws the SAME NotFoundException for a report the account cannot see, without calling the engine'`
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'missing and invisible reports throw the EXACT SAME message — no existence oracle'`
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'reports outside the tenant scope fail with the same not-found error, without calling the engine'`
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'throws UnauthorizedException when currentAccount is absent, without looking up the report'`
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'forwards dPermissions.all as the engine's "permissions" argument'`

### Reglas relacionadas

- **BR-REPORT-006** — la selección efectiva (tras el merge de BR-REPORT-008) se valida contra la whitelist justo después de esta carga.
- **BR-REPORT-011** — la actualización de caché de ejecución se dispara justo tras esta llamada, solo si `tenantId` no es nulo.

---

## BR-REPORT-008 — Los filtros se compilan igual en modo client y server (WHERE para dimensiones y filtros declarados, HAVING para medidas) y los filtros y el orden guardados siempre se aplican, combinados con los de ejecución.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/proposal.md`                |

### Enunciado

Antes de validar y compilar, `mergeRuntimeIntoSelection` fusiona los filtros y el orden almacenados en la instancia con los de la llamada de ejecución: un filtro de ejecución con el mismo `id` que uno almacenado lo SUSTITUYE, pero nunca puede eliminar un filtro almacenado que no nombra; un orden de ejecución no vacío sustituye por completo al almacenado, y uno vacío o ausente conserva el almacenado. La selección EFECTIVA resultante se compila por un único camino (`compileReportFilters` + `ReportQueryBuilder.buildOrderBy`), idéntico para los modos `client` y `server`: un filtro sobre una dimensión o sobre un filtro declarado del cubo genera un predicado `WHERE`; un filtro sobre una medida genera un predicado `HAVING` con la MISMA expresión que compila el `SELECT`.

### Casos exhaustivos

| # | Entrada | Resultado |
| - | ------- | --------- |
| 1 | Filtro de ejecución con el mismo `id` que uno almacenado | El de ejecución sustituye al almacenado |
| 2 | Filtro almacenado con `id` distinto al de cualquier filtro de ejecución | Se conserva y se añade el de ejecución |
| 3 | Orden de ejecución no vacío | Sustituye por completo al orden almacenado |
| 4 | Orden de ejecución vacío o ausente | Se conserva el orden almacenado |
| 5 | Filtro sobre el `id` de una dimensión | `WHERE` con la `expression` de la dimensión, esté o no esa dimensión en `selection.dimensions` |
| 6 | Filtro sobre el `key` de un filtro declarado del cubo (`cube.filters`) | `WHERE` con el `target` propio del filtro declarado |
| 7 | Filtro sobre el `id` de una medida | `HAVING` con la expresión compilada de la medida (`compileMeasureExpression`, la misma del `SELECT`) |
| 8 | Mismos filtros y orden efectivos | El `where`/`having`/`binds` compilados son idénticos en modo `client` y en modo `server` |

### Implementa

- `backend/src/@aurora/modules/report-engine/report-selection.merge.ts:18-34` — `mergeRuntimeIntoSelection()`: sustitución de filtros por id, sustitución completa del orden si el de ejecución no está vacío.
- `backend/src/@aurora/modules/report-engine/execute-report.service.ts:96-97` — Paso 2 del pipeline: invoca `mergeRuntimeIntoSelection` antes de validar.
- `backend/src/@aurora/modules/report-engine/report-filter.compiler.ts:25-75` — `compileReportFilters()`: resuelve cada filtro (dimensión → `where`, filtro declarado → `where`, medida → `having` vía `compileMeasureExpression`).
- `backend/src/@aurora/modules/report-engine/report-query.builder.ts:280-321` — `buildOrderBy()`: mismo camino de compilación de `ORDER BY` para ambos modos.
- `backend/src/@aurora/modules/report-engine/execute-report.service.ts:111-146` — Pasos 6-7: `compiledFilters` y `orderBy` se calculan UNA sola vez y se pasan idénticos a `ClientMode` y `ServerMode`.

### Tests

- `backend/src/@aurora/modules/report-engine/report-selection.merge.spec.ts:'replaces the stored filter with the same id with the runtime filter'`
- `backend/src/@aurora/modules/report-engine/report-selection.merge.spec.ts:'keeps stored filters with other ids and appends the runtime filter'`
- `backend/src/@aurora/modules/report-engine/report-selection.merge.spec.ts:'non-empty runtime sort replaces the stored sort entirely'`
- `backend/src/@aurora/modules/report-engine/report-selection.merge.spec.ts:'empty runtime sort keeps the stored sort'`
- `backend/src/@aurora/modules/report-engine/report-selection.merge.spec.ts:'absent runtime sort keeps the stored sort'`
- `backend/src/@aurora/modules/report-engine/report-filter.compiler.spec.ts:'compiles a dimension filter into where'`
- `backend/src/@aurora/modules/report-engine/report-filter.compiler.spec.ts:'compiles a dimension filter into where even when the dimension is unselected'`
- `backend/src/@aurora/modules/report-engine/report-filter.compiler.spec.ts:'compiles a declared filter into where with its interval predicate'`
- `backend/src/@aurora/modules/report-engine/report-filter.compiler.spec.ts:'compiles a measure filter into having with the compiled measure expression'`
- `backend/src/@aurora/modules/report-engine/execute-report.service.spec.ts:'the same inputs produce the same where/having/binds in both result modes'`

### Reglas relacionadas

- **BR-REPORT-006** — valida la selección EFECTIVA resultante de este merge, antes de la compilación.
- **BR-REPORT-007** — el merge ocurre justo tras cargar la instancia por id.
- **BR-REPORT-003** — el cap de filas en modo `client` se aplica sobre el resultado ya filtrado y ordenado por este camino de compilación.

---

## BR-REPORT-009 — En cada arranque se borra toda fila de informe (de sistema o de usuario) cuyo `definitionKey` no corresponde a ningún cubo registrado, junto con sus favoritos, registrando en el log cada borrado.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/proposal.md`                |

### Enunciado

En cada arranque, tras sembrar las instancias declaradas por los cubos registrados, `ReportingSystemReportLoaderService` borra TODA fila de `reporting_report` — de sistema o creada por un usuario — cuyo `definitionKey` no corresponda a ningún cubo del registro único, junto con sus favoritos (sin cascada a nivel de base de datos), registrando una línea de log por cada borrado. La limpieza se ejecuta incluso cuando no hay ningún cubo registrado: solo la siembra se salta en ese caso.

### Diagrama de cascada

```
boot (ReportingSeeder.onApplicationBootstrap)
  │
  ▼
ReportingSystemReportLoaderService.load()
  │
  ├─ cubos registrados > 0 → seedCubeSystemReports() por cubo → ¿convergió? (sí/no)
  │
  ▼
deleteOrphanReports(convergedCubeKeys)  ← corre SIEMPRE, incluso con 0 cubos
  │
  ├─ branch (a): definitionKey sin ningún cubo registrado → orphan (sistema o usuario)
  ├─ branch (b): fila de SISTEMA de un cubo CONVERGIDO cuyo name ya no está declarado → orphan
  │
  ▼ por cada fila orphan
  borrar favoritos (reportId) → borrar la fila (id) → log "[SystemReportLoad] Deleted orphan report …"
```

### Casos exhaustivos

| # | Fila | Condición | Resultado |
| - | ---- | --------- | --------- |
| 1 | Usuario | `definitionKey` sin cubo registrado (branch a) | Se borra |
| 2 | Sistema | `definitionKey` sin cubo registrado (branch a) | Se borra |
| 3 | Usuario | El `definitionKey` SÍ tiene cubo registrado | Nunca se borra por nombre — branch (b) solo aplica a filas de sistema |
| 4 | Sistema | Cubo registrado convergió este boot (sembró/verificó todas sus instancias) y el `name` de la fila ya no está declarado (branch b) | Se borra |
| 5 | Sistema | Igual que el caso 4 pero el cubo NO convergió este boot (fallo transitorio de siembra) | NO se borra — evita vaciar un cubo registrado por un fallo pasajero |
| 6 | Cualquiera | Ningún cubo está registrado en absoluto | Se salta la siembra; se borran TODAS las filas existentes |
| 7 | Cualquiera | Fila contribuida por un cubo de OTRO bounded context (registro único vía discovery, BR-REPORT-010) | No se orfaniza — el registro ve la unión completa |
| — | — | La limpieza en sí falla (excepción) | Se registra en el log y no se propaga |

### Implementa

- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.ts:101-130` — `load()`: siembra condicional (solo si hay cubos) y llamada incondicional a `deleteOrphanReports()`.
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.ts:263-320` — `deleteOrphanReports()`: branches (a)/(b), borrado de favoritos antes que la fila, log individual por borrado.
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.ts:147-161` — `seedCubeSystemReports()`: devuelve la señal de convergencia (`allSeeded`) que gatea el branch (b).

### Tests

- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'deletes a USER row whose definitionKey no longer matches any registered cube, by id, after its favorites'`
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'deletes a SYSTEM row whose definitionKey no longer matches any registered cube, by id'`
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'leaves a USER row of a REGISTERED cube untouched'`
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'deletes a row of a registered cube whose name is no longer expected, when the cube converged this boot (branch b, unchanged)'`
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'does NOT delete a row of a registered cube when that cube failed to converge this boot'`
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'runs the cleanup and deletes every row when NO cube is registered at all'`
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'seeds and does NOT orphan a row of a cube contributed by ANOTHER bounded context (design D13, registry union)'`
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'logs one [SystemReportLoad] line per deletion naming the definitionKey, id, and system/user'`
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'deletes favorites BEFORE the report row for every deleted row'`
- `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts:'logs and does not throw when the cleanup itself fails'`

### Reglas relacionadas

- **BR-REPORT-004** — todo cubo registrado sigue declarando ≥1 `systemReport`; esta regla es lo que ocurre cuando un cubo DEJA de estar registrado.
- **BR-REPORT-010** — el registro único (unión de contribuciones por BC) es la fuente de verdad que decide qué `definitionKey` sigue vivo.

---

## BR-REPORT-010 — Un cubo solo es descubrible si su BC lo contribuye con `ReportEngineModule.forFeature`; el registro único reúne todas las contribuciones en el arranque y rechaza dos cubos con la misma `key` aunque vengan de BCs distintos.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/proposal.md`                |

### Enunciado

Un cubo solo es descubierto por el motor si el bounded context que lo posee lo contribuye con `ReportEngineModule.forFeature([...])` en su propio módulo `@api` — no existe una relación de importación entre ese módulo y `ReportEngineModule.forRoot()`, importado una única vez por `@api/reporting/reporting.module.ts`. El `ReportRegistry`, propiedad de `forRoot()`, reúne en `onModuleInit()` todas las contribuciones del grafo completo de la aplicación mediante `DiscoveryService`, y hace fallar el arranque nombrando la clave cuando dos cubos — aunque vengan de bounded contexts distintos — declaran la misma `key`.

### Diagrama de cascada

```
@api/iam/iam.module.ts                    @api/<otro-bc>/<otro-bc>.module.ts
  │ ReportEngineModule.forFeature([cube])    │ ReportEngineModule.forFeature([cube'])
  │ → valida el cubo (fail-fast) y provee    │ → ídem
  │   solo un ReportCubeContribution         │
  └───────────────┬───────────────────────────┘
        (sin relación de import entre sí, ni con reporting)
                     │
                     ▼
   @api/reporting/reporting.module.ts → ReportEngineModule.forRoot()
                     │
                     ▼
   ReportRegistry.onModuleInit() — DiscoveryService.getProviders()
                     │
        ┌────────────┴─────────────┐
        ▼                           ▼
  claves únicas → union de cubos   clave duplicada → throw, nombra la key
        │
        ▼
  findByKey() / listAll() — usados por ExecuteReportService,
  el catálogo y ReportingSystemReportLoaderService (BR-REPORT-009)
```

### Casos exhaustivos

| # | Escenario | Resultado |
| - | --------- | --------- |
| 1 | `forFeature()` en un módulo sin relación de import con `forRoot()` | El cubo se encuentra igual por discovery |
| 2 | `findByKey()` con una clave desconocida | Devuelve `undefined` |
| 3 | Cubos contribuidos desde DOS módulos `forFeature()` distintos | Ambos aparecen en el registro único |
| 4 | Ningún módulo contribuye ningún cubo | Registro vacío; no falla |
| 5 | Dos módulos contribuyen un cubo con la MISMA `key` | El arranque falla nombrando la clave duplicada |
| 6 | Un cubo inválido pasado a `forFeature()` | Falla en tiempo de definición del módulo (antes de que DI resuelva nada) |
| 7 | Módulo que solo importa `forFeature()` | No provee `ReportRegistry`, `ExecuteReportService` ni el pool de solo lectura — solo `forRoot()` los provee |
| 8 | `ExecuteReportService` (resuelto desde `forRoot()`) ejecuta un cubo contribuido por un módulo `forFeature()` sin relación de import | Ejecuta correctamente |

### Implementa

- `backend/src/@aurora/modules/report-engine/report-registry.ts:37-57` — `onModuleInit()`: recorre `discovery.getProviders()`, agrupa por `instanceof ReportCubeContribution`, lanza en clave duplicada.
- `backend/src/@aurora/modules/report-engine/report-registry.ts:62-71` — `findByKey()` / `listAll()`.
- `backend/src/@aurora/modules/report-engine/report-cube-contribution.ts:15-17` — `ReportCubeContribution`: clase marcadora que hace posible el `instanceof` check de Discovery.
- `backend/src/@aurora/modules/report-engine/report-engine.module.ts:69-95` — `forRoot()`: registra `ReportRegistry`/`ExecuteReportService`/pool, importa `DiscoveryModule`.
- `backend/src/@aurora/modules/report-engine/report-engine.module.ts:104-114` — `forFeature()`: valida cada cubo con `validateCubeRegistration` y provee solo `ReportCubeContribution`.
- `backend/src/@api/iam/iam.module.ts:58` — `ReportEngineModule.forFeature([accountsByRoleCube])`, contribución del BC `iam`.
- `backend/src/@api/reporting/reporting.module.ts:58` — `ReportEngineModule.forRoot()`, importado una única vez.

### Tests

- `backend/src/@aurora/modules/report-engine/report-registry.spec.ts:'finds a cube contributed via a ReportCubeContribution in an unrelated module'`
- `backend/src/@aurora/modules/report-engine/report-registry.spec.ts:'returns undefined for an unknown key'`
- `backend/src/@aurora/modules/report-engine/report-registry.spec.ts:'resolves cubes contributed from TWO separate modules'`
- `backend/src/@aurora/modules/report-engine/report-registry.spec.ts:'returns an empty registry when no module contributes any cube'`
- `backend/src/@aurora/modules/report-engine/report-registry.spec.ts:'throws naming the key when two modules contribute cubes with the same key'`
- `backend/src/@aurora/modules/report-engine/report-engine.module.spec.ts:'forRoot() in one module + forFeature() in an unrelated module resolve ONE ReportRegistry that finds the contributed cube'`
- `backend/src/@aurora/modules/report-engine/report-engine.module.spec.ts:'ExecuteReportService (resolved from forRoot()) executes a cube contributed by an unrelated forFeature() module'`
- `backend/src/@aurora/modules/report-engine/report-engine.module.spec.ts:'two forFeature() contributions from different modules declaring the same key throw naming it'`
- `backend/src/@aurora/modules/report-engine/report-engine.module.spec.ts:'forFeature() alone provides no ReportRegistry, ExecuteReportService or read-only pool'`
- `backend/src/@aurora/modules/report-engine/report-engine.module.spec.ts:'forFeature() still validates each cube at module-definition time (fail fast)'`

### Reglas relacionadas

- **BR-REPORT-004** — todo cubo registrado sigue declarando ≥1 `systemReport`; la validación corre en `forFeature()`, antes de entrar al registro único.
- **BR-REPORT-009** — la limpieza de huérfanos en el arranque consulta este mismo registro único para decidir qué `definitionKey` sigue vivo.

---

## BR-REPORT-011 — Una fila de informe compartida (`tenantId` nulo, como los informes de sistema) nunca recibe la caché de ejecución (`lastRunAt`, `lastRowCount`), para no exponer el uso de un tenant a otro.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/proposal.md`                |

### Enunciado

Tras una ejecución exitosa, la actualización en segundo plano de la caché de ejecución (`lastRunAt`, `lastRowCount`) solo se dispara cuando `report.tenantId` no es nulo. Una fila compartida (`tenantId` nulo, como todo informe de sistema) es ejecutada por cuentas de tenants distintos; escribir su caché mostraría el recuento de filas y la hora de la última ejecución de un tenant a otro que navega el mismo catálogo. La actualización, cuando se dispara, resuelve la fila por su `id` — nunca por `definitionKey`, que no es único entre tenants y podría hacer que una cuenta pisara la caché de otra.

### Casos exhaustivos

| # | `report.tenantId` | Resultado |
| - | ------------------- | --------- |
| 1 | No nulo (fila propia de un tenant) | Se dispara la actualización `{ reportId, rowCount }` en segundo plano, sin bloquear la respuesta |
| 2 | Nulo (fila compartida / de sistema) | NO se dispara ninguna actualización de caché |
| 3 | No nulo, la actualización falla | El error se registra en el log y se traga; nunca se propaga a quien llamó `executeReport` |
| — | — | La actualización siempre identifica la fila por `id`, nunca por `definitionKey` |

### Implementa

- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.ts:119-135` — `if (report.tenantId != null)`: dispara el update en fire-and-forget solo para filas con tenant.
- `backend/src/@app/reporting/report/application/update-execution-cache/reporting-update-report-execution-cache.handler.ts:37-54` — `main()`: actualiza `lastRunAt`/`lastRowCount` por `id`, nunca por `definitionKey`; atrapa y registra cualquier error sin relanzarlo.

### Tests

- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'dispatches the cache update with { reportId, rowCount } in the background (not awaited)'`
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'a SHARED row (tenantId null) dispatches NO cache update — would leak usage across tenants'`
- `backend/src/@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.spec.ts:'a TENANT-scoped row dispatches the cache update with { reportId, rowCount }'`
- `backend/src/@app/reporting/report/application/update-execution-cache/reporting-update-report-execution-cache.handler.spec.ts:'updates lastRunAt and lastRowCount on the row identified by reportId'`
- `backend/src/@app/reporting/report/application/update-execution-cache/reporting-update-report-execution-cache.handler.spec.ts:'never targets a row by definitionKey (the by-id fix — no cross-tenant IDOR)'`
- `backend/src/@app/reporting/report/application/update-execution-cache/reporting-update-report-execution-cache.handler.spec.ts:'swallows errors from the update service and never throws'`

### Reglas relacionadas

- **BR-REPORT-007** — el fire-and-forget de esta regla corre justo tras la ejecución por id de instancia.

---

## BR-REPORT-012 — Una medida `ratio` compila `numerador / NULLIF(denominador, 0)` sobre dos medidas `aggregate` y se valida contra el guard de cardinalidad a través de sus medidas base.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-25-harden-report-engine-extension-points/proposal.md`                |

### Enunciado

Una medida `kind: 'ratio'` compila `(numerador)::numeric / NULLIF((denominador)::numeric, 0)` sobre dos medidas `aggregate` EXISTENTES del mismo cubo, referenciadas por su `key` — nunca por otra `ratio` (sin anidamiento). Los casts `::numeric` evitan la división entera de Postgres (`COUNT` devuelve `bigint`, y `bigint / bigint` trunca); `NULLIF` convierte un denominador cero en `NULL` en vez de lanzar un error de división por cero. El guard de cardinalidad resuelve una `ratio` a través de sus dos medidas base y, si cualquiera de las dos es insegura por un join `many`, rechaza nombrando la clave de la propia `ratio` — nunca la de su base — para que el autor del cubo actúe sobre el campo que realmente seleccionó.

### Casos exhaustivos

| # | Escenario | Resultado |
| - | --------- | --------- |
| 1 | `ratio` cuyo `numerator`/`denominator` son medidas `aggregate` existentes | Se acepta en el registro del cubo |
| 2 | `ratio` que referencia una clave inexistente | Falla el registro nombrando cubo, `ratio` y clave faltante |
| 3 | `ratio` que referencia otra `ratio` (anidamiento) | Falla el registro nombrando cubo y clave de la `ratio` |
| 4 | `compileMeasureExpression()` sobre una `ratio` | Renderiza `(num)::numeric / NULLIF((den)::numeric, 0)` |
| 5 | `ratio` seleccionada en `SELECT` sin seleccionar sus medidas base | Se renderiza igualmente, con alias por su propia `key` |
| 6 | `ORDER BY` sobre una `ratio` | Usa la MISMA expresión compilada que el `SELECT` |
| 7 | El numerador de una `ratio` es un `SUM` inseguro por un join `many` | El guard de cardinalidad rechaza la EJECUCIÓN, nombrando la `ratio` (no la base) |
| 8 | Ambas medidas base de una `ratio` son seguras | El guard no rechaza |

### Implementa

- `backend/src/@aurora/modules/report-engine/report-cube.validator.ts:59-87` — `validateRatioMeasures()`: exige que numerador y denominador existan y sean `kind: 'aggregate'` (nunca otra `ratio`).
- `backend/src/@aurora/modules/report-engine/report-query.builder.ts:21-35` — `compileMeasureExpression()`: rama `ratio` → `(num)::numeric / NULLIF((den)::numeric, 0)`, la única función que renderiza una medida (usada en `SELECT`, `HAVING` y `ORDER BY`).
- `backend/src/@aurora/modules/report-engine/report-cardinality.guard.ts:124-138` — `resolveBaseMeasures()`: resuelve una `ratio` a sus dos medidas `aggregate` base.
- `backend/src/@aurora/modules/report-engine/report-cardinality.guard.ts:87-101` — `checkCardinality()`: al lanzar, nombra la clave de la medida REFERENCIADA por la selección (la `ratio`), nunca la de su base.

### Tests

- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:'accepts a ratio measure whose numerator and denominator are aggregate measures'`
- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:'throws naming the cube, the ratio key, and the missing key when a ratio references an unknown measure'`
- `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts:'throws naming the cube and the ratio key when a ratio references another ratio'`
- `backend/src/@aurora/modules/report-engine/report-query.builder.spec.ts:'compileMeasureExpression renders a zero-safe ratio over its two base measures'`
- `backend/src/@aurora/modules/report-engine/report-query.builder.spec.ts:'SELECT renders the ratio expression aliased by its key, without selecting its base measures'`
- `backend/src/@aurora/modules/report-engine/report-query.builder.spec.ts:'ORDER BY on a ratio measure uses the ratio expression'`
- `backend/src/@aurora/modules/report-engine/report-cardinality.guard.spec.ts:'rejects a ratio whose numerator is an unsafe SUM through a many join, naming the ratio'`
- `backend/src/@aurora/modules/report-engine/report-cardinality.guard.spec.ts:'does not reject a ratio whose bases are both safe'`

### Reglas relacionadas

- **BR-REPORT-006** — una medida `ratio` pasa por la misma validación de whitelist que cualquier otra medida.

