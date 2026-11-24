## Why

El programa **Valuation Gap Finder** ya tiene su primera vista de analista en producción: la **change 1** (`add-gap-finder-analyst-workbench-backtesting`) construyó las FUNDACIONES del workbench (subárbol hand-authored, routing/nav propios, `WorkbenchPageShell` de 5 estados, `WorkbenchCard`, `WorkbenchPageHeader`, `NullableValue`/`formatEsNumber`, tokens semánticos `--success`/`--warning`, `listContainerClass('standalone')`) y la vista V9 Backtesting como pattern-setter.

Esta es la **change 2 del programa** (tier Complex). Construye la **V3 · Informe — cabecera-veredicto**: lo primero que ve el analista al abrir un estudio (`design_handoff_valuation_gap_finder/README.md` §V3, `capturas/03-v3-informe.png`). Es el núcleo respaldado del informe: el veredicto de 5 niveles, el rango de valor razonable bear/base/bull contra el precio actual, el semáforo de deuda y el margen de seguridad — todo ello **BACKED por el motor de cálculo** (`ENGINE_VERSION`), persistido en columnas de primera clase del agregado `study` (más el `fullReport` JSONB para la atribución del delta y la versión del motor).

Hoy no existe ninguna ruta que muestre un estudio: los 23 CRUD generados son back-office, no producto. El analista necesita la cabecera-veredicto de flujo del PRD. Como V1/V2/V4 aún no existen para navegación cruzada, la entrada "Informe" abre un **selector compacto de estudios recientes** que enruta a `/gap-finder/workbench/report/:id`.

El principio rector es la **honestidad de datos**: cada campo o está respaldado por el motor y se construye completo, o se muestra con el estado de primera clase **«— sin dato»** (nunca un cero ni una celda vacía). El bloque de **Sentimiento** (Corto/Medio/Largo) se renderiza íntegramente como «sin dato» porque los percentiles (`marketSentimentPct`/`sectorSentimentPct`/`assetSentimentPct`) son NULL hoy (la capa de sentimiento, Fase 6, no está construida — ADR-005 / BR-GAPFINDER-012).

## What Changes

- **Nueva ruta `report/:id`** en el `workbench.routes.ts` hand-authored (hermano de los CRUD generados, sin cabecera `@aurora-catalyst-generated`) + **nuevo ítem de navegación "Informe"** (`lucideFileChartColumn`, `permission: gapFinder.study.get`) en `workbench.navigation.ts`. El menú se mantiene honesto: solo se añade el ítem con la vista que funciona.

- **Selector de estudios** (`report/` sin id, o un ítem que precede al informe): lista los estudios recientes (`studyDate desc`) con ticker + veredicto + fecha, y/o búsqueda por ticker; al elegir uno enruta a `report/:id`. Reutiliza `STUDY_LIST_CONFIG` (paginate) vía el barrel del módulo `study` generado.

- **Vista V3 cabecera-veredicto** (`workbench/features/report`), compuesta por componentes de dominio LOCALES a `workbench/ui/` (Solution mode, sin promoción a `@aurora/components`):
  - **VerdictScale**: 5 barras (Muy sobrevalorada → Muy infravalorada); la activa (`study.verdict`) más alta y coloreada semánticamente, resto `--muted`. Debajo, veredicto en su color + margen de seguridad como `TraceableNumber`.
  - **FairValueRange**: pista con gradiente `destructive → muted → success`; dots bear/base/bull (`study.fairValueLow/Base/High`), línea vertical `--primary` = precio actual (`study.price`), fila de upside (bear/base/bull % + divisa). Divisa desde `study.company.reportingCurrency`.
  - **DebtTrafficLight**: semáforo de 3 puntos + ratio mono `TraceableNumber`, con doble vara — absoluta (bandas documentadas) y relativa a peers (`study.netDebtEbitda` vs `study.peerMedianNetDebtEbitda`). `debtEquity` e `interestCoverage` se muestran como «sin dato» (el motor los persiste NULL hoy — ver design.md §Deuda).
  - **SentimentPercentiles → estado «sin dato»**: las tres microbarras (Corto 1m / Medio 6m / Largo 24m) renderizan como una fila «— sin dato» de primera clase (percentiles NULL hoy).
  - **Δ vs estudio anterior**: tarjeta con la atribución **coarse real** del motor (`fullReport.delta_vs_previous`): etiqueta de causa dominante (`price`/`fundamentals`/`composition_changed`) + `deltaScore` + `deltaUpsideBasePct` + `deltaVerdict`. NO se fabrica un desglose €-por-driver que el motor no da.
  - **TraceableNumber (versión LIGHT)**: subrayado punteado + tooltip (fuente + timestamp). Reutilizable en `workbench/ui/`. El drill-down por click se difiere.

- **Cabecera del informe**: ticker mono + nombre (`study.company.ticker`/`name`) + badges (divisa, «fecha · engine vX.Y», SourceBadge «FMP · timestamp») + botones (Exportar/Evolución quedan como placeholders deshabilitados: V4 no existe todavía). La versión del motor sale de `study.fullReport.appendix.engine_version`; el timestamp del SourceBadge de `study.fullReport.appendix.generated_at` (o `study.createdAt`) — ver design.md §Cabecera.

- **i18n**: nuevas claves `gap-finder.report.*` en el scope `gap-finder` (ya existente, `provideTranslocoScope('gap-finder')`) + clave del ítem "Informe" en el scope `navigation`.

- **Sin cambios de backend**: `study` ya expone `company` (relación con `ticker`/`name`/`reportingCurrency`) y `fullReport` (escalar `JSON`) sobre GraphQL. No hace falta ningún campo/consulta/permiso nuevo. (Verdict de los technical checks — ver design.md §Data access.)

## In scope

- Ruta `report/:id` + ítem de navegación "Informe" + selector de estudios recientes.
- La cabecera-veredicto V3 completa: VerdictScale, FairValueRange, DebtTrafficLight, margen de seguridad, cabecera con badges, tarjeta Δ (coarse real), SentimentPercentiles como estado «sin dato».
- `TraceableNumber` (versión LIGHT: tooltip fuente+timestamp) reutilizable en `workbench/ui/`.
- El fetcher de find-by-id del estudio (con la relación `company` incluida vía `constraint`) y el fetcher de estudios recientes del selector.
- Mappers/derivaciones puras testeables: posicionamiento del FairValueRange en la pista, clasificación del semáforo de deuda, cómputo del upside, mapeo de la atribución del delta, mapeo de la query del selector.
- i18n de la vista y del ítem de navegación.

## Out of scope (diferido a changes posteriores del programa)

- **Renderer de las secciones narrativas del informe** (`fullReport`, contrato de 12 secciones de `plantilla-informe-estudio.md`): el "motor de reportes de Catalyst" del diseño **NO es** el `ReportEngineModule` (ese renderiza tablas de cubos SQL). V3 necesitaría un renderer bespoke del `fullReport` JSONB, pero las secciones narrativas (`sentiment`, `sector_thesis`, `external_thesis`, `narrative_md`, `thesisSummary`) son NULL hoy (sin capa de IA). No se construye un renderer vacío ahora.
- **SentimentMatrix 3×3** (valoración × sentimiento): depende de los percentiles de sentimiento, NULL hoy (Fase 6).
- **TraceableNumber con drill-down por click**: la versión LIGHT (tooltip) es lo que se entrega; el drill-down se difiere.
- **Botones Exportar / Evolución activos**: Evolución enruta a V4 (no existe); Exportar necesita el renderer de secciones. Se dejan como placeholders deshabilitados.
- **Lanzador global ⌘K**: sigue diferido (heredado de change 1, prematuro con pocas vistas).
- **Vistas V1/V2/V4–V8**: cada una es su propia change futura.

## Program context (multi-change)

| Paso | Alcance | Change |
| --- | --- | --- |
| 1 | Fundaciones del workbench + V9 Backtesting (pattern-setter) | `add-gap-finder-analyst-workbench-backtesting` (archivada) |
| **2 (ESTA)** | V3 Informe — cabecera-veredicto (núcleo respaldado) + ruta/selector | `add-gap-finder-report-verdict-header` |
| 3..N | Renderer de secciones narrativas (cuando exista IA), SentimentMatrix, V1/V2/V4–V8 | changes futuras |
| Final | Limpieza: subgrupo "Maestros", retirar CRUDs que no son producto | change de limpieza |

## Business rules affected

None. La vista V3 es **read-only** sobre datos ya persistidos por el motor de cálculo; no crea ni modifica ninguna invariante de dominio. Las reglas del motor/estudio siguen intactas y NO se citan desde código de UI: `BR-GAPFINDER-004` (snapshot inmutable — la vista solo lee, jamás muta un estudio), `BR-GAPFINDER-010` (determinismo del motor), `BR-GAPFINDER-012` (el sentimiento nunca ajusta valoración — la vista lo respeta renderando el bloque de sentimiento NULL como «sin dato», sin inventar señal). Consultado `blueprint/gap-finder/business-rules/study.md`: ninguna regla gobierna la capa de presentación.

**Nota sobre umbrales del semáforo de deuda**: la clasificación absoluta en bandas (bajo/normal/elevado/alto riesgo) que pide `plantilla-informe-estudio.md` §5 NO está codificada como salida del motor (el motor solo emite `netDebtEbitda`/`peerMedianNetDebtEbitda` y usa `debtPenalty.thresholdOverPeerMedian` para el SCORE, no para una clasificación de UI). Por tanto esta change deriva el semáforo en el frontend con umbrales documentados como constantes (ver design.md §Deuda). NO se declara una BR aquí (es una change frontend, no dueña de invariantes de dominio); si estas bandas se vuelven autoritativas deberían migrar al motor como una futura BR + campo `debtFlag` — se anota como candidata, no se crea.

## Harness rules applicable

- **HR-CODEGEN-001 — COMPLY (`frontend/src/app/**`)**: la vista V3 es UI de analista NET-NEW dentro del subárbol hand-authored `workbench/` (sin cabecera `@aurora-catalyst-generated`, sobrevive a `catalyst generate`). NO es un shadow module ni una copia paralela de un módulo generado. Los 23 CRUD y el `study/` generado quedan intactos y alcanzables por URL; se REUTILIZAN sus artefactos (`STUDY_LIST_CONFIG`, `study.graphql` `fields`, `STUDY_DETAIL_CONFIG`) vía el barrel del módulo, sin duplicarlos. El único fichero generado-adyacente tocado es `workbench.routes.ts`/`workbench.navigation.ts` (hand-authored, ya existentes de change 1).
- **HR-MODES-001 — COMPLY**: Solution mode. Los componentes de dominio viven locales a `workbench/ui/` (sin stories ni promoción a `@aurora/`); no se propone ningún cambio de generador ni de `@aurora-catalyst-cli`.
- **HR-ACL-001 — COMPLY**: el `fullReport` JSONB llega como escalar `JSON`; se parsea a un tipo TS espejo estrecho (`StudyDeltaView`, `StudyReportAppendix`) con narrowing puntual, SIN `as unknown as`. El tipo canónico `GapFinderStudy` de `@src/src/app/aurora.types` es la fuente para las columnas.

## Security gate

**DOES NOT APPLY**: frontend-only, read-only. Reutiliza el permiso existente `gapFinder.study.get` (el mismo del CRUD generado); no introduce endpoint, permiso, secreto ni superficie de auth nueva. No toca `o-auth/`, `iam/`, guards, SOPS ni queries raw. Superficie de seguridad intacta → no se ejecuta `/security-review`.
