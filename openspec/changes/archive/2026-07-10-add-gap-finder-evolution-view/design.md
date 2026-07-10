# Design — Gap Finder V4 · Evolución del ticker

## Context and goal

Construir la vista **V4 · Evolución del ticker** (`design_handoff_valuation_gap_finder/README.md` §V4), reutilizando ÍNTEGRAMENTE las fundaciones de change 1/2: `WorkbenchPageShell` (5 estados), `WorkbenchCard`, `WorkbenchPageHeader`, `NullableValue` + `formatEsNumber`, `es-timestamp-format`, `listContainerClass('standalone')`, tokens `--success`/`--warning`/`--destructive`, el wrapper `AuroraChart` (ECharts) y el patrón `report-selector` (au-data-table paginado calcado de `iam/tag`). No se reinventa ninguno.

El patrón de vista NO está abierto: lo fijaron V9 (change 1) y V3 (change 2). Esta change lo hereda y añade: una gráfica temporal con markpoints, un comparador de estudios, un selector de empresas y el wiring del botón «Evolución» de la V3. Las decisiones de peso son **de dónde sale cada dato** (technical checks) y **cómo se dibujan los markpoints en el canvas** (TC5), documentadas abajo con verdict.

## Technical checks — VERDICTS (leídos del código real en el worktree)

### TC1 · Serie de precios — el módulo `historical-price` NO tiene data-access FRONTEND

- **Backend COMPLETO**: `gapFinderPaginateHistoricalPrices` (+ `gapFinderGetHistoricalPrices`), el tipo `GapFinderHistoricalPrice`, el handler/servicio de paginate y el permiso `gapFinder.historicalPrice.get` existen (`backend/src/@api/gap-finder/historical-price/**`, `backend/src/@app/gap-finder/gap-finder.seed.ts`). **NO hace falta cambio de backend.**
- **Frontend AUSENTE**: NO existe `frontend/src/app/domains/admin/apps/gap-finder/historical-price/` ni ningún `HISTORICAL_PRICE_LIST_CONFIG`. (El módulo `ticker-history` es OTRO agregado — cambios de ticker, no precios.)
- **Verdict: AUTORAR una query narrow LOCAL al workbench** (`workbench/data-access/evolution.graphql.ts`), no reutilizar un config inexistente ni generar el módulo CRUD. La query es un objeto GraphQL string espejo del patrón generado (`gapFinderPaginateHistoricalPrices($query, $constraint) { pagination { total rows { id priceDate close } count } }`), consumida por `queryPaginate<GapFinderHistoricalPrice>` desde `@aurora`. Variables: `where: { companyId: { eq: companyId } }`, `order: [{ field: 'priceDate', dir: 'asc' }]`, `limit: EVOLUTION_PRICE_LIMIT`.
  - **`EVOLUTION_PRICE_LIMIT ≈ 2700`** (constante documentada): ~10 años × ~252 días hábiles/año. Por debajo del cap del DSL (`DEFAULT_MAX_LIMIT = 10000`), así que una sola llamada trae la ventana completa. Sin paginación de scroll (la gráfica necesita la serie entera).
  - Campo de cierre = **`close`** (decimal[12,4], misma escala que `study.price`); eje temporal = **`priceDate`** (date). `companyId` es la FK (clave natural compuesta `(companyId, priceDate)`).
  - **Alternativa descartada — generar el módulo frontend `historical-price`** (`catalyst generate`): añadiría un CRUD de 2 pantallas + entrada potencial al menú generado, es una corrida de CLI y saca la change de Solution mode. La query narrow local es el mínimo honesto (misma filosofía que change 2, que autora en `workbench/` sin generar CRUD nuevo).

### TC2 · Decisiones por empresa — FILTRO DIRECTO por `companyId` (no relation-nested via study)

- **`decision.aurora.yaml` tiene una FK `companyId` DENORMALIZADA** (además de `studyId`), con descripción explícita: *«Denormalización deliberada respecto a study.companyId: permite listar el historial de decisiones de una empresa sin pasar por study»*. La corrección respecto al briefing: NO hace falta un `where: { study: { companyId: {eq} } }` relation-nested.
- **Verdict: `where: { companyId: { eq: companyId } }` DIRECTO** sobre `gapFinderPaginateDecisions` (reusando `DECISION_LIST_CONFIG`). Más simple y robusto que el relation-nested. (El DSL SÍ soporta relation-nested where —`catalyst-query-dsl`—, pero aquí es innecesario porque hay columna directa.)
- **Ancla temporal del marcador de decisión (x)**: cada decisión se ancla point-in-time al estudio que la motivó (`BR-GAPFINDER-001`), así que la x del rombo = `study.studyDate` del estudio ligado por `studyId`, y la y = `decision.priceAtDecision`. El `fields` generado de `decision` YA sub-selecciona `study { studyDate price verdict ... }`; para que el eager-load ocurra el fetch pasa `constraint` con `relations: { study: true }` (gotcha `graphql_fields_vs_sequelize_include`: la sub-selección en `fields` no basta). `priceAtDecision` es NOT NULL (siempre presente).
- **Verificación en tasks**: confirmar que `study.studyDate` llega poblado en la respuesta de `gapFinderPaginateDecisions` con el `constraint` de relación (o, si el eager-load de la relación anidada no llega, caer al `studyDate` de la lista de estudios ya traída, cruzando por `studyId`).

### TC3 · Marcadores de earnings — SIN FUENTE DE DATOS → se OMITEN

- Búsqueda exhaustiva de "earnings" en gap-finder: solo existe un escalar `watchlist-item.nextEarnings` (una única fecha «próxima presentación», por empresa en watchlist) y menciones en prosa/fixtures. **NO existe ningún agregado que persista una SERIE de fechas de resultados** para dibujar hitos a lo largo del tiempo.
- **Verdict: OMITIR la serie de earnings por completo** (sin serie ECharts vacía fantasma). La tarjeta de la gráfica muestra una **nota honesta i18n** («Los hitos de resultados aún no tienen fuente de datos»). Se anota como candidata a change futura cuando exista el agregado. **Nunca fabricar** fechas de earnings.

### TC4 · Comparador de estudios — reusa los estudios de la empresa ya traídos

- Los estudios de la empresa se traen UNA vez (`gapFinderPaginateStudies`, `STUDY_LIST_CONFIG`) con `where: { companyId: { eq } }`, `order: [{ field: 'studyDate', dir: 'desc' }]`, `relations` para `company`. Ese MISMO array alimenta (a) los markpoints de estudios de la gráfica y (b) los dos `hlm-select` del comparador — sin segunda query.
- **Por defecto** los dos selects arrancan en los DOS estudios más recientes (`studyDate` desc → índices 0 y 1). Filas de la tabla comparativa: **Veredicto** (label es-ES vía `DEFAULT_VERDICT_LABELS`/i18n), **Valor base** (`fairValueBase`), **Rango bear–bull** (`fairValueLow`–`fairValueHigh`), **Precio en la fecha** (`price`), **Sentimiento** («— sin dato», Fase 6 — percentiles NULL, ADR-005/BR-GAPFINDER-012). Columna **Δ** = diferencia (B − A) por fila numérica, coloreada por signo (verde `+`, rojo `−`, `--muted` cero/sin dato), formateada es-ES (`formatEsNumber`).
- **<2 estudios** → estado degradado honesto del comparador (mensaje «esta empresa tiene un solo estudio / ninguno; no hay nada que comparar»), NUNCA una tabla con celdas fabricadas. Los `fairValue*` NULL de un estudio degradado → `NullableValue` «sin dato» por celda (el Δ de una fila con un NULL → «sin dato», no un número).
- **Math del Δ = función pura testeable** `deriveStudyComparison(studyA, studyB): ComparisonRow[]` en `study-comparator.derive.ts` (+ `.spec.ts`).

### TC5 · Markpoints en el canvas — SCATTER, no `MarkPointComponent`

- `AuroraChart` (`@aurora/components/chart`) registra `LineChart` y **`ScatterChart`** vía `use([...])`, pero **NO** registra `MarkPointComponent` ni `MarkLineComponent`. Añadirlos obligaría a EDITAR `@aurora/components/chart` (framework mode, fuera de alcance).
- **Verdict: los "markpoints" se dibujan como DOS series `scatter` superpuestas a la línea** (ScatterChart ya registrado → cero cambios en `@aurora`, se mantiene Solution mode). Scatter da control por-punto de `symbol` (`'circle'` / `'diamond'`), `itemStyle.color` y `label`, y posiciona en coordenadas `[x=fecha, y=precio]` de forma natural — exactamente lo que necesitan estudios y decisiones. Alternativa (registrar `MarkPointComponent` en el wrapper) descartada: tocaría `@aurora`.
- **Estudios**: serie scatter, `symbol: 'circle'`, un punto por estudio en `[study.studyDate, study.price]`, `itemStyle.color` = color semántico del veredicto (mapeo reusando la semántica de `monotonicity-chart`: OVERVALUED→`--destructive`, FAIRLY_VALUED→`--muted-foreground`, UNDERVALUED→`--success`), `label` `S1..Sn` (mono, orden cronológico asc).
- **Decisiones**: serie scatter, `symbol: 'diamond'`, un punto por decisión en `[study.studyDate del estudio ligado, decision.priceAtDecision]`, `itemStyle.color` = `--foreground`, `label` «Entrada».
- **Resolución de tokens semánticos para canvas** (patrón `monotonicity-chart`, TC verificado): `AuroraChart` re-tematiza SUS claves (`color`/`textStyle`/`legend`/ejes) pero NO alcanza el `itemStyle.color` por-punto horneado en `series.data[]`. Por tanto el componente `PriceEvolutionChart` LEE los tokens (`--destructive`/`--success`/`--muted-foreground`/`--foreground`) con `getComputedStyle(host)` (rasterizados a `rgb()` si hiciera falta, como el wrapper) y los pasa RESUELTOS al builder puro, con su propio `MutationObserver` sobre `class` de `<html>`/`<body>` (debounce 50ms) para re-tematizar en palette/dark-mode swap. `afterNextRender` + `onDestroy` disconnect.
- **Layout ECharts (README §V4)**: `sampling: 'lttb'` en la serie `line` (downsampling para ~2700 puntos sin perder forma), `grid.right ≥ 44px` (espacio para las etiquetas de la derecha), `legend` arriba-derecha, etiquetas de scatter **escalonadas** para evitar colisiones (alternar `label.position` top/bottom o `offset` por índice — lógica en el builder puro). Fechas sin precio ingerido → la línea deja el hueco (ECharts), nunca se interpola (BR-GAPFINDER-014).
- **Builder puro** `buildEvolutionOption(priceSeries, studyPoints, decisionPoints, theme, labels): EChartsCoreOption` en `price-evolution-chart.options.ts` (+ `.spec.ts`), DOM/DI-free (theme y labels llegan ya resueltos) — patrón idéntico a `monotonicity-chart.options.ts`.

### TC6 · Permisos — todos EXISTEN (verificado en el seed)

`backend/src/@app/gap-finder/gap-finder.seed.ts` siembra: `gapFinder.company.get`, `gapFinder.historicalPrice.get`, `gapFinder.study.get`, `gapFinder.decision.get` (+ el grupo `gapFinder.access`). El ítem de navegación se gatea con **`gapFinder.company.get`** (la empresa es la entidad primaria de la vista); las 4 lecturas están cubiertas por permisos ya sembrados. **Sin permiso nuevo.**

## Decision 1 — Routing, navegación e icono

- **Rutas** en `workbench.routes.ts` (hand-authored, hermano de los CRUD generados):
  - `evolution` (sin id, `pathMatch: 'full'`) → `evolution-selector.page` con `resolve: { companies: companiesSelectorResolver }` (empresas paginadas). Listada ANTES de `evolution/:companyId` para que el path vacío case el selector, no un companyId `""`.
  - `evolution/:companyId` → `evolution.page` con `resolve: { data: evolutionResolver }` (composite: empresa + serie de precios + estudios + decisiones).
- **Navegación** en `workbench.navigation.ts`: nuevo ítem dentro del grupo "Valuation Gap Finder", tras "Informe":
  ```
  { title: 'Evolución del ticker', translation: 'navigation.Evolution',
    url: '/gap-finder/workbench/evolution', icon: 'lucideChartLine',
    permission: 'gapFinder.company.get' }
  ```
- **Icono**: `lucideChartLine` NO está en el `gapFinderIcons` generado ni en `gapFinderWorkbenchIcons` (hoy `{}`). Se AÑADE a `workbench-icons.providers.ts` (`gapFinderWorkbenchIcons = { lucideChartLine }`) para que el sidebar y la cabecera lo resuelvan. Verificar que no colisiona con un icono ya registrado (TS2783). Menú honesto: solo se añade el ítem con la vista que funciona.
- **Wiring del botón «Evolución» de la V3** (`features/report/report.page.ts`): el `<button hlmBtn ... disabled>{{ t('gap-finder.report.Evolution') }}</button>` del slot `actions` pasa a **activo** con `(click)="goToEvolution()"`, donde `goToEvolution()` hace `this.router.navigate(['/gap-finder/workbench/evolution', this.study().companyId])`. `companyId` es columna de `study` (NOT NULL). El botón **«Exportar» SIGUE `disabled`** (fuera de alcance; comentario de follow-up junto al botón).

## Decision 2 — Data access (por capa)

- **Resolvers = fetchers** (`queryPaginate`/`queryFindById` de `@aurora`), NUNCA composables (los resolvers no tienen lifecycle para signals — `catalyst-data-layer`). Refetch dentro de la página vía `useGraphql*`/`usePaginatedDataTable` si hace falta.
- **`companiesSelectorResolver`** (ruta `evolution`): `queryPaginate<GapFinderCompany>(COMPANY_LIST_CONFIG.queryPagination, 'pagination', COMPANY_LIST_CONFIG.fields, { query: { offset:0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([{ id:'ticker', desc:false }]) } })`. La página consume `usePaginatedDataTable` con `COMPANY_LIST_CONFIG` (patrón `report-selector.page.ts` calcado 1:1) y hace `.seed(resolved)`.
- **`evolutionResolver`** (ruta `evolution/:companyId`): `forkJoin` de cuatro fetchers, devolviendo un composite `EvolutionResolvedData` (empresa + precios + estudios + decisiones), para que la página abra con todo cargado:
  1. `queryFindById<GapFinderCompany>(COMPANY_DETAIL_CONFIG.queryObject, COMPANY_DETAIL_CONFIG.objectKey, companyId, COMPANY_DETAIL_CONFIG.fields)` — cabecera (ticker/name).
  2. `queryPaginate<GapFinderHistoricalPrice>(paginateHistoricalPricesQuery, 'pagination', PRICE_FIELDS, { query: { where: { companyId: { eq: companyId } }, order: [{ field:'priceDate', dir:'asc' }], limit: EVOLUTION_PRICE_LIMIT } })` — query AUTORADA local (TC1).
  3. `queryPaginate<GapFinderStudy>(STUDY_LIST_CONFIG.queryPagination, 'pagination', STUDY_LIST_CONFIG.fields, { query: { where:{ companyId:{ eq: companyId } }, order:[{ field:'studyDate', dir:'asc' }], limit: STUDY_SERIES_LIMIT, relations: STUDY_RELATIONS } })` — markpoints + comparador.
  4. `queryPaginate<GapFinderDecision>(DECISION_LIST_CONFIG.queryPagination, 'pagination', DECISION_LIST_CONFIG.fields, { query: { where:{ companyId:{ eq: companyId } }, order:[{ field:'studyId', dir:'asc' }], limit: DECISION_SERIES_LIMIT, relations: { study: true } } })` — markpoints de decisiones (TC2).
- **Tipos canónicos** de `@src` (`gap-finder.types.ts` / `@api/graphql`): `GapFinderCompany`, `GapFinderHistoricalPrice`, `GapFinderStudy`, `GapFinderDecision`, `GapFinderStudyVerdictEnum`. Sin `as unknown as` (HR-ACL-001).
- **`AuroraChart` se importa del sub-barrel** `@src/src/@aurora/components/chart` (NUNCA del barrel raíz `@aurora`, que lo excluye a propósito: ~186KB echarts, solo en rutas lazy). La ruta `evolution/:companyId` es lazy (`loadComponent`), así que el peso de echarts queda en su chunk.

## Decision 3 — Breakdown de componentes (locales a `workbench/ui/`)

Cada componente es un **renderer dumb** (input/output, sin data-access); la página posee las strings traducidas y las derivaciones. Los números/opciones derivados van por funciones puras `*.derive.ts` / `*.options.ts` con su `.spec.ts` (patrón `monotonicity-chart`/`engine-version-table` de change 1).

| Componente | Input backing | Lógica pura (TDD) | Estado «sin dato» / degradado |
| --- | --- | --- | --- |
| **PriceEvolutionChart** | `priceSeries` (close×priceDate), `studyPoints`, `decisionPoints`, `theme` (tokens resueltos), `labels` | `buildEvolutionOption()`: line (`lttb`) + 2 scatter (círculo estudios verdict-color / rombo decisiones `--foreground`), etiquetas escalonadas, `grid.right≥44`, legend top-right | serie de precios vacía → estado «sin cobertura de precios» (no eje vacío); huecos por fecha → ECharts deja el gap (BR-GAPFINDER-014); earnings OMITIDO + nota i18n (TC3) |
| **StudyComparator** | `studies: GapFinderStudy[]`, selección A/B | `deriveStudyComparison(a,b)`: filas Veredicto/ValorBase/Rango/Precio/Sentimiento + Δ con signo | `studies.length < 2` → estado degradado «nada que comparar»; celda con NULL → Δ «sin dato» |
| **EvolutionSelector (page)** | `COMPANY_LIST_CONFIG` + columnas ticker/name | mapeo de columnas del selector (`getEvolutionSelectorColumns`) | `WorkbenchPageShell` `empty` si no hay empresas |

- **Mapeo de markpoints (puro)**: `mapStudyMarkers(studies): StudyMarker[]` y `mapDecisionMarkers(decisions): DecisionMarker[]` (`evolution-markers.derive.ts` + `.spec.ts`): proyectan cada estudio/decisión a `{ date, price, color-role, label }`, filtrando los que no tienen fecha/precio plotables (nunca fabrican coordenada). Alimentan a `buildEvolutionOption`.
- **Página `evolution.page.ts`**: `WorkbenchPageHeader` (icon `lucideChartLine` + título "Evolución del ticker" + subtítulo con ticker/name de la empresa) POR ENCIMA; dentro, `WorkbenchCard` con el `PriceEvolutionChart` (altura explícita `class="block h-80"` — echarts exige host con altura) y su nota de earnings; debajo, `WorkbenchCard` con el `StudyComparator`. Todo envuelto en `WorkbenchPageShell` (5 estados).
- **Página `evolution-selector.page.ts`**: calco 1:1 de `report-selector.page.ts` — `usePaginatedDataTable<GapFinderCompany>({ paginate, columns, searchableColumnIds, defaultPageSize, relations })`, columna de acciones prepend (sticky-left) con `flexRenderComponent(EvolutionSelectorActionsCell, { inputs: { onRequestOpen: (c) => this.onOpen(c) } })`, `au-data-table`/`au-table-search`/`au-table-pagination`. `onOpen(company)` → `this.router.navigate(['/gap-finder/workbench/evolution', company.id])`.

## Decision 4 — Estados (5) derivados de la carga

`WorkbenchState` derivado (change 1): `loading` (resolver/refetch en vuelo), `error` (query falló → `hlm-alert` + reintentar; `healthUrl` sigue `null`, V8 no existe), `empty` (selector sin empresas / `:companyId` inexistente → empty con acción «volver al selector»), `degraded` (empresa sin serie de precios y/o sin estudios → banner ámbar + las tarjetas afectadas en su estado degradado), `normal`. La detección de `degraded` se apoya en `priceSeries.length === 0` o `studies.length === 0`.

## Decision 5 — Reuse de change 1/2 (explícito)

| Fundación | Uso en V4 |
| --- | --- |
| `WorkbenchPageShell` | 5 estados de la página de evolución y del selector de empresas |
| `WorkbenchCard` | card de la gráfica + card del comparador + card del selector |
| `WorkbenchPageHeader` (MUST) | cabecera de página icon+título+subtítulo |
| `AuroraChart` (`@aurora/components/chart`) | line + scatters de la gráfica; se CONSUME sin modificar (TC5) |
| patrón `monotonicity-chart` (component lee tokens → builder puro) | resolución de color semántico por-punto para canvas |
| patrón `report-selector` (`usePaginatedDataTable` + actions-cell) | selector de empresas calcado 1:1 |
| `NullableValue` + `formatEsNumber` + `es-timestamp-format` | celdas del comparador y del Δ, «sin dato» de primera clase |
| `DEFAULT_VERDICT_LABELS` (`verdict-scale`) | labels de veredicto del comparador y (fallback) de los markpoints |
| `listContainerClass('standalone')` | contenedor de página |
| tokens `--success`/`--destructive`/`--muted-foreground`/`--foreground` | color de markpoints y del Δ por signo |
| patrón resolver-fetcher + `*.derive.ts`/`*.options.ts` + `.spec.ts` | data access y lógica pura testeable |

## Decision 6 — i18n

Scope `gap-finder` (ya existente, `provideTranslocoScope('gap-finder')`; JSON en `frontend/public/i18n/gap-finder/{es,en}.json`). Nuevas claves `gap-finder.evolution.*` (título, subtítulo, leyenda de la gráfica, nota de earnings sin fuente, etiquetas de series «Estudios»/«Decisiones»/«Entrada», cabeceras del comparador y sus filas, estado degradado «nada que comparar», estados del shell, título/subtítulo/empty del selector de empresas, label de acción «Ver evolución»). Clave `navigation.Evolution` en el scope `navigation` (eager) para el ítem del sidebar. Los componentes dumb reciben strings por `input()` con default español (patrón `NullableValue`/`WorkbenchPageShell`), sin `*transloco` sobre elementos con `<ng-content>` (transloco-i18n RULE 1). Reutiliza `gap-finder.report.Evolution` (ya existe) para el botón de la V3.

## Deferred (con dependencia de fase)

- **Serie de earnings en la gráfica**: sin agregado que persista fechas de resultados (TC3). Se difiere hasta que exista la fuente; hoy nota honesta.
- **Botón «Exportar» de la V3**: sigue placeholder (necesita el renderer de secciones narrativas del `fullReport`, inexistente).
- **Columna «Sentimiento» del comparador con dato real**: percentiles NULL hoy (Fase 6).
- **Zoom/brush temporal, tooltips ricos por-punto con enlace al informe**: la gráfica entrega line + scatters + legend; el drill-down por click de un markpoint al informe (`report/:studyId`) es una mejora natural pero se difiere si añade complejidad al MVP (evaluar en apply).

## Alternatives considered (breves)

- **Generar el módulo frontend `historical-price`** (`catalyst generate`): descartado — añade CRUD + corrida de CLI + posible ruido de menú, fuera de Solution mode. Query narrow local es el mínimo honesto (TC1).
- **`MarkPointComponent`/`MarkLineComponent` de ECharts para los markers**: descartado — obligaría a editar `@aurora/components/chart` (framework mode). Scatter ya registrado cubre el caso con más control por-punto (TC5).
- **Filtrar decisiones por `where: { study: { companyId: {eq} } }` (relation-nested)**: descartado — `decision` tiene `companyId` denormalizado; el filtro directo es más simple y es para lo que existe esa columna (TC2).
- **Recomputar/interpolar precios en huecos**: descartado — viola BR-GAPFINDER-014 (nunca fabricar precio); ECharts deja el gap.
