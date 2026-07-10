# Design — Gap Finder V3 Informe: cabecera-veredicto

## Context and goal

Construir la **cabecera-veredicto** de la vista V3 · Informe (`design_handoff_valuation_gap_finder/README.md` §V3, `capturas/03-v3-informe.png`), reutilizando ÍNTEGRAMENTE las fundaciones de la change 1: `WorkbenchPageShell` (5 estados), `WorkbenchCard`, `WorkbenchPageHeader`, `NullableValue` + `formatEsNumber`, `listContainerClass('standalone')`, tokens `--success`/`--warning`. No se reinventa ninguno.

El diseño no está abierto: el patrón de vista lo fijó V9 (change 1). Esta change lo hereda y añade cinco componentes de dominio nuevos + una ruta + un selector. La única decisión de peso es **de dónde sale cada dato** (technical checks), documentada abajo con verdict.

## Technical checks — VERDICTS (leídos del código real en el worktree)

### 1. Superficie de lectura de `study` — company + find-by-id + recientes

- **Relación `company` EXPUESTA**: `study.graphql.ts` (`fields`, generado) ya subselecciona `company { id ticker name sector industry country cik isin fiscalYearEnd reportingCurrency }`. La divisa de la cabecera sale de `study.company.reportingCurrency`.
- **Find-by-id**: `STUDY_DETAIL_CONFIG` + `queryFindById(queryObject, objectKey, id, fields)` (patrón de `studyDetailResolver`). **GOTCHA (memory `graphql_fields_vs_sequelize_include`)**: la subselección GraphQL de `company` en `fields` NO dispara por sí sola el eager-load en el backend Aurora; el resolver debe pasar un `constraint` con la relación incluida o `company` vuelve `null`. → El fetcher de V3 DEBE pasar `constraint` con la relación `company` (equivalente al `getRelationsNode(...)` que usa `studyListResolver`, o un `relations`/`include` explícito). Tarea de verificación en tasks.md.
- **Estudios recientes (selector)**: `STUDY_LIST_CONFIG` (`queryPagination`/`paginationKey: 'pagination'`/`fields`) vía `queryPaginate`, con `order: [{ field: 'studyDate', dir: 'desc' }]` y `relations` para traer `company` (patrón idéntico a `backtestingResolver` de change 1). El módulo `study` NO excluye `paginate` (`excludedOperations` solo quita count/getRaw/max/min/sum/updateAndIncrement/upsert).

### 2. Δ vs estudio anterior — PERSISTIDO en `fullReport`, coarse, real

**Verdict: RENDER (no diferir).** El motor SÍ computa un delta real: `EngineInputAssembler.findPreviousStudy` carga el estudio más reciente previo de la misma empresa, `mapPreviousStudy` lo convierte en `StudyDeltaSnapshot`, y `computeEngineResult` produce `result.delta` (`StudyDeltaResult`). `compute-study.handler.buildFullReport` lo persiste en **`study.fullReport.delta_vs_previous`**.

Forma de `StudyDeltaResult` (`study-delta-result.model.ts`):
```
{ hasPrevious: boolean; reason?: string;
  deltaScore?: number|null; deltaUpsideBasePct?: number|null;
  deltaVerdict?: { previous: Verdict; current: Verdict }|null;
  attribution: 'price'|'fundamentals'|'composition_changed'|null;
  comparable: boolean }
```
Es la **atribución coarse** (etiqueta de causa dominante + deltas agregados), NO un desglose €-por-driver. La tarjeta Δ renderiza exactamente esto:
- `hasPrevious: false` → estado «primer estudio de esta empresa» (empty), NO un cero.
- `comparable: false` (`composition_changed`) → aviso de que el peer group cambió y rompe la comparabilidad, junto a los deltas.
- resto → etiqueta de causa (`price`/`fundamentals`) + `deltaScore` + `deltaUpsideBasePct` + transición de veredicto, coloreados por signo.

**No hay recompute cliente-side**: el delta ya viaja persistido. La fuente es `fullReport.delta_vs_previous` (JSONB), NO una columna top-level — se parsea con un tipo TS espejo estrecho (`StudyDeltaView`), sin `as unknown as` (HR-ACL-001).

### 3. Cabecera — «engine vX.Y» + SourceBadge (FMP · timestamp)

- **Versión del motor**: NO existe columna dedicada en `study` (BR-GAPFINDER-010, caso 6). Vive ÚNICAMENTE en **`study.fullReport.appendix.engine_version`**. La cabecera la lee de ahí.
- **SourceBadge**: no hay un campo `source`/`sourceTimestamp` en `study`. El timestamp sale de **`study.fullReport.appendix.generated_at`** (ISO, lo estampa `buildFullReport`) o, como fallback, `study.createdAt`. La etiqueta de proveedor es **"FMP" estática** (hoy el único `ProfileProvider` del BC). → La SourceBadge se renderiza HONESTA: «FMP · {generated_at es-ES}»; si `appendix.generated_at` falta, cae a `createdAt`. Es parcial por diseño (un solo proveedor), no fabricado.

### 4. Semáforo de deuda — umbrales

- El motor **no emite una clasificación/flag de deuda**. Emite `netDebtEbitda` y `peerMedianNetDebtEbitda` (columnas), y usa `ENGINE_PARAMETERS.debtPenalty.thresholdOverPeerMedian: 1` (una vuelta sobre la mediana de peers) solo para PENALIZAR el `compositeScore`, no para una banda de UI.
- **`debtEquity` e `interestCoverage` se persisten NULL hoy** (`compute-study.handler.ts:248-249`). → En V3 se muestran como «— sin dato» (NullableValue). El semáforo usa solo `netDebtEbitda` (banda absoluta) + comparación con `peerMedianNetDebtEbitda` (vara relativa).
- **Clasificación = derivación frontend** con umbrales documentados como constantes (la banda absoluta que pide `plantilla-informe-estudio.md` §5 no está en el motor). Lógica pura testeable `deriveDebtTrafficLight(netDebtEbitda, peerMedianNetDebtEbitda): { level: 'low'|'normal'|'elevated'|'high'|'unknown', relative: 'below'|'inline'|'above'|'unknown' }`. Umbrales absolutos documentados en el módulo (constantes con comentario citando §5); vara relativa: `> peerMedian + debtPenalty.thresholdOverPeerMedian` ⇒ «por encima». `netDebtEbitda === null` ⇒ `unknown` («sin dato»). Nota de gobernanza (proposal §Business rules): candidata a BR + campo `debtFlag` del motor si se vuelven autoritativas; hoy NO se declara BR.

## Decision 1 — Routing y navegación

- **Ruta** en `workbench.routes.ts` (hand-authored, hermano de los CRUD generados):
  - `report/:id` → `report.page` con `resolve: { study: studyReportResolver }` (find-by-id con `constraint` que incluye `company`).
  - `report` (sin id) → `report-selector.page` (selector de estudios recientes) con `resolve: { studies: recentStudiesResolver }`.
- **Navegación** en `workbench.navigation.ts`: nuevo ítem "Informe" dentro del grupo "Valuation Gap Finder":
  ```
  { title: 'Informe', translation: 'navigation.Report',
    url: '/gap-finder/workbench/report', icon: 'lucideFileChartColumn',
    permission: 'gapFinder.study.get' }
  ```
  El icono `lucideFileChartColumn` se añade a `workbench-icons.providers.ts` (evitando duplicar si ya existe → TS2783). Menú honesto: solo se añade el ítem con la vista que funciona.

## Decision 2 — Data access (por capa)

- **Resolvers = fetchers** (`queryFindById`/`queryPaginate` de `@aurora`), NUNCA composables (los resolvers no tienen lifecycle para signals — catalyst-data-layer). Refetch dentro de la página vía `useGraphql*` si hace falta.
- **`studyReportResolver`**: `queryFindById<GapFinderStudy>(STUDY_DETAIL_CONFIG.queryObject, objectKey, id, fields)` **pasando `constraint` con la relación `company`** (ver technical check 1). Reutiliza `STUDY_DETAIL_CONFIG` del barrel `study` generado (HR-CODEGEN-001: reutilizar, no duplicar).
- **`recentStudiesResolver`**: `queryPaginate<GapFinderStudy>(STUDY_LIST_CONFIG.queryPagination, 'pagination', fields, { query: { offset:0, limit: N, order: [{field:'studyDate',dir:'desc'}], relations } })`. `N` acotado (p.ej. 25 recientes); búsqueda por ticker vía `where` sobre la relación `company.ticker` si se implementa el filtro.
- **Parsing de `fullReport`**: escalar `JSON` → tipos TS espejo estrechos en `report.types.ts` (`StudyDeltaView` ← `delta_vs_previous`; `StudyReportAppendix` ← `appendix.{engine_version,generated_at}`), narrowing puntual, sin `as unknown as` (HR-ACL-001). Las COLUMNAS (`verdict`, `price`, `fairValue*`, `upsideBasePct`, `compositeScore`, `netDebtEbitda`, `peerMedianNetDebtEbitda`) se leen tipadas de `GapFinderStudy`.

## Decision 3 — Breakdown de componentes (locales a `workbench/ui/`)

Cada componente es un **renderer dumb** (input/output, sin data-access); la página posee las strings traducidas y las derivaciones. Los números derivados van por funciones puras `*.derive.ts` con su `.spec.ts` (patrón `engine-version-table.derive.ts` de change 1).

| Componente | Input backing | Lógica pura (TDD) | Estado «sin dato» |
| --- | --- | --- | --- |
| **VerdictScale** | `study.verdict` (enum 5) | orden fijo Muy sobrevalorada→Muy infravalorada; mapea verdict→índice activo + color semántico | verdict es NOT NULL (siempre presente) |
| **FairValueRange** | `fairValueLow/Base/High`, `price`, `upsideBasePct`, `company.reportingCurrency` | `deriveFairValuePositions()`: mapea bear/base/bull/price a % de posición en la pista (clamp 0–100, orden, precio fuera de rango); `deriveUpsideRow()`: bear/base/bull % | si `fairValue*` NULL (estudio degradado) → pista «sin dato» |
| **DebtTrafficLight** | `netDebtEbitda`, `peerMedianNetDebtEbitda` | `deriveDebtTrafficLight()` (technical check 4) | `netDebtEbitda` NULL → «sin dato»; `debtEquity`/`interestCoverage` siempre «sin dato» hoy |
| **Margen de seguridad** | `upsideBasePct` (o `compositeScore` como respaldo) | formateo es-ES + signo; TraceableNumber | `upsideBasePct` NULL → «sin dato» |
| **SentimentPercentiles** | `marketSentimentPct`/`sectorSentimentPct`/`assetSentimentPct` | — (NULL hoy) | **siempre** fila «— sin dato» de primera clase (ADR-005/BR-GAPFINDER-012) |
| **Δ card** | `fullReport.delta_vs_previous` (`StudyDeltaView`) | `deriveDeltaView()`: mapea `attribution`+deltas a etiqueta/signos; ramas `hasPrevious`/`comparable` | `hasPrevious:false` → empty «primer estudio» |
| **TraceableNumber (light)** | valor + fuente + timestamp | — (presentación) | envuelve `NullableValue` cuando el valor es null |

- **TraceableNumber (light)**: subrayado punteado (`decoration-dotted`) + `hlm-tooltip` con «fuente · timestamp». Reutilizable; el drill-down por click se DIFIERE (no hay superficie de trazabilidad por-número aún). Se usa en margen de seguridad, ratio de deuda y (opcional) valores del rango.
- **Cabecera**: `WorkbenchPageHeader` (icon `lucideFileChartColumn` + título "Informe" + subtítulo) POR ENCIMA; dentro de un `WorkbenchCard` XL, la fila de identidad (ticker mono + nombre + badges divisa / «fecha · engine vX.Y» / SourceBadge) y la grid `1.1fr 1.5fr 1fr` (VerdictScale | FairValueRange | Deuda+Sentimiento). Botones Evolución/Exportar como placeholders deshabilitados (V4/renderer no existen).

## Decision 4 — Estados (5) derivados de la query

`WorkbenchState` derivado de la carga del estudio (change 1): `loading` (resolver en vuelo/refetch), `error` (query falló → `hlm-alert` + reintentar; `healthUrl` sigue `null`, V8 no existe), `empty` (selector: sin estudios / find-by-id: id inexistente → empty con acción "volver al selector"), `degraded` (banner ámbar cuando el estudio trae degradación — p.ej. `fairValue*` o múltiplos NULL — + los campos afectados como chips «sin dato»), `normal`. La detección de `degraded` puede apoyarse en `fullReport.appendix.degradation` o en la presencia de NULLs en los campos de cabecera.

## Decision 5 — Reuse de change 1 (explícito)

| Fundación (change 1) | Uso en V3 |
| --- | --- |
| `WorkbenchPageShell` | scaffold de los 5 estados de la página del informe y del selector |
| `WorkbenchCard` | card XL de la cabecera + card de la tarjeta Δ + card del selector |
| `WorkbenchPageHeader` (MUST) | cabecera de página icon+título+subtítulo |
| `NullableValue` + `formatEsNumber` | todo número; base del estado «sin dato» de sentimiento/deuda/upside |
| `listContainerClass('standalone')` | contenedor de página |
| tokens `--success`/`--warning`/`--destructive`/`--muted`/`--primary` | color semántico (verde infravalorado / rojo sobrevalorado) |
| patrón resolver-fetcher + `*.derive.ts`+`.spec.ts` | data access y lógica pura testeable |

## Decision 6 — i18n

Scope `gap-finder` (ya existente, `provideTranslocoScope('gap-finder')` — patrón de `backtesting.page.ts`). Nuevas claves `gap-finder.report.*` (título, subtítulo, etiquetas de VerdictScale, filas de upside, semáforo, delta, sentimiento «sin dato», estados del shell). Clave `navigation.Report` en el scope `navigation` (eager) para el ítem del sidebar. Los componentes dumb reciben las strings por `input()` con default español (patrón `NullableValue`/`WorkbenchPageShell`), sin `*transloco` sobre elementos con `<ng-content>` (transloco-i18n RULE 1).

## Deferred (con dependencia de fase)

- **Renderer de secciones narrativas de `fullReport`** (12 secciones de `plantilla-informe-estudio.md`): las secciones narrativas (`sentiment`, `sector_thesis`, `external_thesis`, `narrative_md`) son NULL hoy (sin capa de IA, Fase 6). El "motor de reportes de Catalyst" del diseño NO es `ReportEngineModule` (ese es para cubos SQL). Se difiere hasta que exista la capa de IA.
- **SentimentMatrix 3×3**: depende de los percentiles de sentimiento (NULL hoy).
- **TraceableNumber drill-down por click**: sin superficie de trazabilidad por-número aún.

## Alternatives considered (breves)

- **Recompute del delta cliente-side** (comparar los dos estudios más recientes): descartado — el motor YA persiste el delta con atribución en `fullReport.delta_vs_previous`; recomputar duplicaría lógica y perdería la atribución de causa (`peerGroupHash`/vintages) que el cliente no tiene.
- **Clasificación de deuda en el motor (campo `debtFlag`)**: correcto a largo plazo (BR-ownable), pero fuera de alcance de una change frontend; hoy se deriva en UI con umbrales documentados y se anota la candidata.
- **Ruta `report/:id` directa sin selector**: sin V1/V2/V4 no hay entrada de navegación cruzada; el selector es la entrada honesta mínima.
