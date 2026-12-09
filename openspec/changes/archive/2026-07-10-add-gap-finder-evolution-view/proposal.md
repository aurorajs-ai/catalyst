## Why

El programa **Valuation Gap Finder** ya tiene dos vistas de analista en producción: la **change 1** (`add-gap-finder-analyst-workbench-backtesting`) construyó las FUNDACIONES del workbench (subárbol hand-authored, routing/nav propios, `WorkbenchPageShell` de 5 estados, `WorkbenchCard`, `WorkbenchPageHeader`, `NullableValue`/`formatEsNumber`, `es-timestamp-format`, tokens semánticos `--success`/`--warning`, `listContainerClass('standalone')`, el wrapper ECharts `AuroraChart` con la vista V9 Backtesting como pattern-setter). La **change 2** (`add-gap-finder-report-verdict-header`, archivada) añadió la **V3 · Informe — cabecera-veredicto**: el estudio individual como snapshot inmutable, con su selector de estudios recientes calcado del patrón `iam/tag`.

Esta es la **change 3 del programa** (tier Complex). Construye la **V4 · Evolución del ticker** (`design_handoff_valuation_gap_finder/README.md` §V4). Donde la V3 muestra UN estudio (un snapshot en el tiempo), la V4 muestra la **serie temporal de una empresa**: la cotización de cierre a lo largo de los años, con los estudios y las decisiones del analista marcados sobre esa línea, más un comparador entre dos estudios cualesquiera de esa empresa. Es la lectura longitudinal que exige `BR-GAPFINDER-004` («cada estudio es un snapshot inmutable; **la evolución se lee comparando estudios, no editándolos**») — esta vista es, literalmente, la implementación de la parte «leer la evolución» de esa regla.

Hoy la V3 ya deja un botón «Evolución» en la cabecera del informe como **placeholder deshabilitado**, esperando a que esta vista exista. Esta change lo activa.

El principio rector se mantiene: **honestidad de datos**. Cada serie o marcador o está respaldado por datos persistidos y se dibuja, o se OMITE (nunca una serie vacía fantasma, nunca un marcador fabricado). En particular, los **hitos de resultados (earnings)** que pide el diseño §V4 **NO tienen fuente de datos** —ningún módulo persiste fechas de publicación de resultados— así que se OMITEN de la gráfica por completo, con una nota honesta en la tarjeta. La columna **Sentimiento** del comparador se muestra «— sin dato» (Fase 6, percentiles NULL — ADR-005 / BR-GAPFINDER-012).

## What Changes

- **Dos rutas nuevas** en el `workbench.routes.ts` hand-authored (hermano de los CRUD generados, sin cabecera `@aurora-catalyst-generated`):
  - **`evolution`** (sin id) → **selector de empresas**, calcado 1:1 del patrón `report-selector` (que a su vez calca `iam/tag`): un `au-data-table` paginado de empresas (ticker + nombre) con una celda de acciones «Ver evolución» que enruta a `evolution/:companyId`.
  - **`evolution/:companyId`** → la **vista V4 Evolución del ticker**.

- **Nuevo ítem de navegación "Evolución del ticker"** (`lucideChartLine`, `permission: gapFinder.company.get`) en `workbench.navigation.ts`, dentro del grupo "Valuation Gap Finder". El menú se mantiene honesto: solo se añade el ítem con la vista que funciona.

- **Wiring del botón "Evolución" de la V3**: el botón placeholder de la cabecera del informe (`report.page.ts`) pasa de deshabilitado a **navegar a `/gap-finder/workbench/evolution/:companyId`** de la empresa del estudio (`study.companyId`). El botón **"Exportar" SIGUE siendo placeholder** (fuera de alcance; se anota como follow-up).

- **Vista V4** (`workbench/features/evolution`), compuesta por componentes de dominio LOCALES a `workbench/ui/` (Solution mode, sin promoción a `@aurora/components`):
  - **PriceEvolutionChart** (`AuroraChart` = ECharts): una serie `line` del cierre (`historicalPrice.close`) sobre el eje temporal (`priceDate`, ~10 años ≈ 2.700 puntos, con `sampling: 'lttb'`), + **dos series `scatter` superpuestas** que hacen de "markpoints": **estudios** (símbolo círculo, coloreado por veredicto vía tokens semánticos resueltos en runtime, etiqueta `S1..Sn` mono) posicionados en `study.studyDate` × `study.price`; **decisiones** (símbolo rombo, `--foreground`, etiqueta «Entrada») posicionadas en la `studyDate` del estudio que las ancló × `decision.priceAtDecision`. Etiquetas escalonadas para evitar colisiones, margen derecho de la grid ≥44px, leyenda arriba-derecha (README §V4).
  - **StudyComparator**: dos `hlm-select` con los estudios de la empresa (`studyDate` desc), por defecto los dos más recientes; tabla de comparación con filas Veredicto, Valor base, Rango bear–bull, Precio en la fecha, Sentimiento («— sin dato», Fase 6), y una columna **Δ** coloreada por signo (es-ES, `formatEsNumber`). Si la empresa tiene <2 estudios → estado degradado/vacío honesto del comparador.

- **i18n**: nuevas claves `gap-finder.evolution.*` en el scope `gap-finder` (ya existente, `provideTranslocoScope('gap-finder')`) + clave del ítem "Evolución del ticker" en el scope `navigation`.

- **Sin cambios de backend**: la API GraphQL ya expone todo lo necesario (`gapFinderPaginateHistoricalPrices`, `GapFinderHistoricalPrice`, `gapFinderPaginateStudies`, `gapFinderPaginateDecisions`, `gapFinderFindCompanyById`) con sus permisos ya sembrados. No hace falta ningún campo/consulta/permiso nuevo. (Verdict de los technical checks — ver design.md §Technical checks.)

## In scope

- Ruta `evolution` (selector de empresas) + ruta `evolution/:companyId` (vista) + ítem de navegación "Evolución del ticker".
- Wiring del botón "Evolución" de la V3 (`report.page.ts`) hacia `evolution/:companyId`.
- `PriceEvolutionChart`: serie de precios (line + `lttb`) + dos series scatter de markpoints (estudios / decisiones), con color semántico resuelto en runtime para el canvas.
- `StudyComparator`: dos selects de estudios + tabla comparativa con columna Δ coloreada por signo; estado degradado con <2 estudios.
- Selector de empresas (`au-data-table` paginado, actions-cell) calcado del `report-selector`.
- Los fetchers de datos: precios (query local narrow sobre `gapFinderPaginateHistoricalPrices`), estudios de la empresa (`STUDY_LIST_CONFIG`), decisiones de la empresa (`DECISION_LIST_CONFIG`), empresa por id (`COMPANY_DETAIL_CONFIG`) y empresas paginadas del selector (`COMPANY_LIST_CONFIG`).
- Mappers/derivaciones puras testeables: builder de la opción ECharts (línea + scatters), mapeo de markpoints (study→punto, decision→punto), math del Δ del comparador, variables del fetch de la serie de precios, mapeo de filas del selector de empresas.
- i18n de la vista, del comparador y del ítem de navegación.

## Out of scope (diferido / explícito)

- **Serie de hitos de resultados (earnings) en la gráfica**: **NO existe fuente de datos** (ningún módulo persiste fechas de publicación de resultados). Se OMITE la serie por completo (sin serie vacía fantasma) y se muestra una nota honesta en la tarjeta indicando que los marcadores de earnings aún no tienen fuente. Candidata a una change futura cuando exista el agregado que persista esas fechas.
- **Botón "Exportar" de la V3**: sigue como placeholder deshabilitado (necesita el renderer de secciones narrativas del `fullReport`, aún inexistente). Se anota como follow-up.
- **Columna "Sentimiento" del comparador con dato real**: los percentiles de sentimiento son NULL hoy (Fase 6, ADR-005 / BR-GAPFINDER-012); la fila se renderiza «— sin dato».
- **Módulo frontend generado de `historical-price`**: NO se genera (sería un `catalyst generate` + un CRUD de más en el árbol). La vista lee la query ya expuesta por el backend con un objeto de consulta narrow local al workbench (ver design.md §Technical check 1).
- **Vistas V1/V2/V5–V8**: cada una es su propia change futura.

## Program context (multi-change)

| Paso | Alcance | Change |
| --- | --- | --- |
| 1 | Fundaciones del workbench + V9 Backtesting (pattern-setter) | `add-gap-finder-analyst-workbench-backtesting` (archivada) |
| 2 | V3 Informe — cabecera-veredicto (snapshot inmutable) + ruta/selector | `add-gap-finder-report-verdict-header` (archivada) |
| **3 (ESTA)** | V4 Evolución del ticker — serie temporal + markpoints + comparador de estudios + selector de empresas | `add-gap-finder-evolution-view` |
| 4..N | V1/V2/V5–V8, serie de earnings (cuando exista fuente), renderer de secciones narrativas | changes futuras |
| Final | Limpieza: subgrupo "Maestros", retirar CRUDs que no son producto | change de limpieza |

## Business rules affected

None. La vista V4 es **read-only** sobre datos ya persistidos; no crea ni modifica ninguna invariante de dominio. Reglas consultadas en `blueprint/gap-finder/business-rules/` (índice `blueprint/business-rules-index.json`):

- **`BR-GAPFINDER-004`** (`study.md` — «cada estudio es un snapshot inmutable; **la evolución se lee comparando estudios, no editándolos**») → **la vista la CUMPLE por diseño**: solo LEE estudios y los compara (comparador + markpoints), jamás muta un estudio. Esta change es la materialización de la parte «leer la evolución» de la regla; no la contradice ni la extiende.
- **`BR-GAPFINDER-006`** (`company.md` — «el histórico cuelga SIEMPRE de `companyId`, nunca del ticker») → **CUMPLE**: todas las series (precios, estudios, decisiones) se filtran por `companyId` (la ruta es `evolution/:companyId`, no `:ticker`).
- **`BR-GAPFINDER-001`** (`decision.md` — «toda decisión queda anclada al estudio que la motivó») → **CUMPLE / RESPETA**: el marcador de decisión se ancla point-in-time a la `studyDate` del estudio que la motivó (vía la FK `studyId`), no a «hoy».
- **`BR-GAPFINDER-014`** (`historical-price.md` — «sin cobertura de precio degrada, nunca fabrica precio») → **CUMPLE**: fechas sin precio ingerido no se dibujan (ECharts deja el hueco), nunca se interpola un cierre fabricado.

Ninguna regla gobierna la capa de presentación. No se declara ninguna BR nueva (es una change frontend, no dueña de invariantes de dominio).

## Harness rules applicable

Rutas gobernadas (índice `blueprint/harness-rules-index.json`, `byPath`): `frontend/src/app/domains/admin/apps/**` → `HR-BARRELS-001`, `HR-BARRELS-002`; `frontend/src/app/**` → `HR-MODES-001`, `HR-CODEGEN-001`.

- **HR-CODEGEN-001 — COMPLY (`frontend/src/app/**`)**: la vista V4 es UI de analista NET-NEW dentro del subárbol hand-authored `workbench/` (sin cabecera `@aurora-catalyst-generated`, sobrevive a `catalyst generate`). NO es un shadow module ni una copia paralela de un módulo generado. Los CRUD generados (`study/`, `decision/`, `company/`) quedan intactos y alcanzables por URL; se REUTILIZAN sus artefactos (`STUDY_LIST_CONFIG`, `DECISION_LIST_CONFIG`, `COMPANY_LIST_CONFIG`, `COMPANY_DETAIL_CONFIG`, sus `fields`) vía el barrel del módulo, sin duplicarlos. Los únicos ficheros generado-adyacentes tocados son `workbench.routes.ts` / `workbench.navigation.ts` / `workbench-icons.providers.ts` (hand-authored, ya existentes) y `report.page.ts` (hand-authored de change 2, para el wiring del botón). El módulo `historical-price` NO tiene data-access frontend generado; se AUTORA una query narrow local al workbench (ver design.md TC1), no un shadow del CRUD.
- **HR-MODES-001 — COMPLY**: Solution mode. Los componentes de dominio viven locales a `workbench/ui/` (sin stories ni promoción a `@aurora/`); no se propone ningún cambio de generador ni de `aurora-catalyst-cli`. El `AuroraChart` (`@aurora/components/chart`) se CONSUME tal cual (ya registra `LineChart` + `ScatterChart`); NO se modifica (ver TC5: los markpoints se hacen con scatter, no con `MarkPointComponent`, precisamente para no tocar `@aurora`).
- **HR-BARRELS-001 / HR-BARRELS-002 — COMPLY (`apps/**`)**: los configs generados se importan por el barrel público del módulo (`study`, `decision`, `company` `index.ts`), sin deep-imports a ficheros hoja. La vista expone su superficie por el `workbench/index.ts` existente.
- **HR-ACL-001 — COMPLY**: no se usa `as unknown as`. Los tipos canónicos (`GapFinderStudy`, `GapFinderDecision`, `GapFinderCompany`, `GapFinderHistoricalPrice`) salen de `@src` (`gap-finder.types.ts` / `@api/graphql`); narrowing puntual con assertions locales si hiciera falta parsear algún escalar, nunca doble cast.

## Security gate

**DOES NOT APPLY**: frontend-only, read-only. Reutiliza permisos existentes ya sembrados (`gapFinder.company.get`, `gapFinder.historicalPrice.get`, `gapFinder.study.get`, `gapFinder.decision.get` — verificados en `backend/src/@app/gap-finder/gap-finder.seed.ts`); no introduce endpoint, permiso, secreto ni superficie de auth nueva. No toca `o-auth/`, `iam/`, guards, SOPS, uploads ni queries raw. Superficie de seguridad intacta → no se ejecuta `/security-review`.
