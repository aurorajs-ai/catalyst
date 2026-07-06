# Bounded Context: gap-finder

## Dominio

Valuation Gap Finder: herramienta personal de análisis de inversión que detecta **gaps de valoración** entre el precio de mercado de una empresa y su valor razonable, comparándola contra competencia directa, sector y mercado, con sentimiento en tres niveles, persistiendo cada análisis como snapshot inmutable para construir un histórico de evolución — tanto del mercado como del juicio del propio usuario.

**Documentos normativos** (fuente de verdad metodológica, en `gap-finder/` en la raíz del repo):

- `PRD-valuation-gap-finder-v1.1.md` — requisitos (FR/NFR), fases, ADRs.
- `valuation-gap-tool-v2.md` — especificación funcional y metodológica (KPIs, baremo, sentimiento) y modelo de datos SQL original.
- `plantilla-informe-estudio.md` — contrato del `fullReport` JSONB de `study`.
- `pipeline-estudio-n8n.md` — contrato del webhook de estudio y crons (fases posteriores).

**Estado**: Fase 3b-ii implementada (change `add-gap-finder-backtest-runner`) sobre la Fase 3b-i (change `add-gap-finder-historical-price`), la Fase 2b (change `add-gap-finder-fx-normalization`), la Fase 3 (change `add-gap-finder-engine`), la Fase 2a (change `add-gap-finder-source-ingestion`) y la Fase 1 (esquema + CRUD generado). El BC tiene ya cuatro capas de lógica de dominio hand-written:

- **Puertos de fuentes** intra-BC en `@app/gap-finder/sources/` (PRD §4.3): `SourceAdapter` base + `FundamentalsProvider` (con `asOf` point-in-time por filingDate), `EstimatesProvider`, `PeersProvider`, `ProfileProvider`, desde Fase 2b `FxRateProvider` (`getFxRate(base, quote, date)`, `CAPABILITY.MACRO_SERIES`), y desde Fase 3b-i `HistoricalPriceProvider` (`getPriceSeries(ticker, from, to)`, `CAPABILITY.QUOTES`); modelos canónicos (incl. `CanonicalFxRate`, `CanonicalHistoricalPrice`) y errores tipados (`SourceRateLimitedError` / `SourceNotFoundError` / `SourceDownError`).
- **Adaptador FMP** (`sources/infrastructure/adapters/fmp/`): HttpService + backoff 429, key por env (`FMP_API_KEY`, inerte sin ella), mappers puros con fixtures JSON **reales** (API **stable** de FMP capturada 2026-07-05 — los endpoints legacy /api/v3-v4 devuelven 403 a suscripciones nuevas; divergencias de wire documentadas en el README del adaptador). Desde Fase 2b captura también `fiscalPeriodEnd` (fecha exacta de cierre fiscal, del campo `date` del statement — distinta de `filingDate`). Desde Fase 3b-i, `FmpHistoricalPriceAdapter` (clase separada de `FmpAdapter`, mismo id `fmp` y mismo `FmpHttpClient`, capacidad `CAPABILITY.QUOTES`) sirve la serie histórica de precios mergeando DOS descargas `/stable` por fecha: `/historical-price-eod/full` (autoritativa de qué días existen, lee `close`) + `/historical-market-capitalization` (enriquece `marketCap` por fecha, `undefined` si no cubre). **Gotcha crítico verificado en vivo (2026-07-06)**: el path correcto es `/historical-price-eod/full` — el path desnudo `/historical-price-eod` devuelve **404**; el `/light` existe pero usa `price` (no `close`), incompatible con el mapper. Fixtures de precios recapturadas del wire REAL `/full` (con open/high/low/volume/vwap/change; el mapper consume solo `close`); datos en orden DESCENDENTE (el mapper y la ingesta no dependen del orden).
- **Adaptador FRED** (`sources/infrastructure/adapters/fred/`, Fase 2b): clon 1:1 del patrón de resiliencia FMP — key por env (`FRED_API_KEY`, inerte sin ella), backoff 429/5xx, mapeo a errores tipados. ÚNICA capacidad: FX (`CAPABILITY.MACRO_SERIES`). Gotcha documentado en su README: las series `DEX*` de FRED NO tienen dirección uniforme (`DEXUSEU` = USD por EUR; `DEXJPUS` = JPY por USD, requiere inversión) — el mapper normaliza siempre a la dirección `base→quote` pedida. Fixtures hoy SINTÉTICAS (sin `FRED_API_KEY` real disponible en este entorno); primera captura real diferida al backfill (8.1).
- **Ingesta** (`@app/gap-finder/ingestion/`): identidad G1 → 10y financieros (upsert idempotente por companyId+fiscalYear, ahora incluye `fiscalPeriodEnd`) → vintages append-only (ADR-004) → peer group semilla; cuarentena G3 ruidosa, caché 7 días con `force`, degradación por peer (FR-18). Desde Fase 2b, tras ingerir target+peers, un paso de grupo separado (`resolveGroupFxRates`, design D8 Opción B) resuelve y persiste idempotentemente (por `baseCurrency`/`quoteCurrency`/`rateDate`) las tasas FX que el grupo necesita contra `COMPARISON_CURRENCY` (env, default USD) — dedup por par, degradación honesta (sin tasa fabricada) cuando FRED no cubre una divisa. Disparador `POST /api/gap-finder/ingestion/ingest` (`@Auth('gapFinder.ingestion.create')`, permisos en el seed). Filas `fmp` y `fred` en `sourceRegistry` sembradas al boot con `health: UNKNOWN`. Desde Fase 3b-i, un **backfill dirigido** `ingestHistoricalPriceSeries(companyId, ticker, from, to)` (design D10) resuelve la serie de precios de una empresa y la persiste idempotente por la fecha RESUELTA (`priceDate`) — re-ingesta de ventana solapada no duplica; dos filas a la misma fecha resuelta colapsan. **NO se llama desde `ingestTicker`** (ni tiene ruta HTTP hoy): es el método que invocará el runner de backtesting de Fase 3b-ii; para el smoke se invoca vía contexto Nest standalone. Ticker sin resolver (p.ej. NXT, IPO posterior a la ventana) degrada honesto (0 filas, sin fabricar).
- **Motor de valoración** (`@app/gap-finder/engine/`, README dedicado en esa carpeta): núcleo puro (`engine/domain/`, cero imports NestJS/BD/HTTP, pinned por test) que implementa el baremo §4, rango justo + DCF inverso §5, track record §6 y cuota/deuda relativa §7 — desde Fase 2b (`ENGINE_VERSION` `1.1.0`) la cuota de mercado suma ingresos NORMALIZADOS a divisa común (`revenue · fxRate`), corrigiendo el bug G2 de mezcla de divisas; 3 golden datasets de regresión (el de AAPL congela tasas FX documentadas-plausibles para SONY/TSM). Ensamblador `EngineInputAssembler` (`engine/application/`) con la semántica `asOfDate` (point-in-time, filtra por `filingDate`/`estimateDate` y NUNCA llama al `ProfileProvider` en ese modo) y, desde Fase 2b, el lookup FX point-in-time por punto anual (tasa más reciente `≤ fiscalPeriodEnd`, compuesta con `asOfDate`). Desde Fase 3b-i (design D4-D6) el ensamblador resuelve el `marketSnapshot` de cada empresa en modo `asOf` desde el agregado `historical-price` (fila con `priceDate` más reciente `≤ asOfDate`, lookup de BD dentro del ensamblador — el `HistoricalPriceProvider` es sourcing-only, consumido por el backfill): el `marketSnapshot` del llamante pasa de OBLIGATORIO a **override opcional** (si viene, gana y corta el lookup histórico — "y si el precio hubiera sido X"; si falta, se usa el precio histórico). Peer sin fila histórica ≤ asOf → degrada honesto (`peersWithoutSnapshot`, sentinel `{price:0}`, sin fabricar); target sin override NI histórico → `MissingMarketSnapshotError`. flow `POST /api/gap-finder/engine/compute` (`@Auth('gapFinder.engine.create')`) vía `ComputeStudyHandler` — persiste un `study` NUEVO (BR-GAPFINDER-004: siempre create) + `market_share` idempotente en modo live, NUNCA persiste en modo `asOfDate`. El motor puro NO se tocó y `ENGINE_VERSION` NO se bumpeó en 3b-i (design D9: es I/O de ensamblado, no cambio de fórmula).
- **Runner de backtesting walk-forward** (`@app/gap-finder/backtest/`, Fase 3b-ii): `BacktestRunner` (design D1, inline v1a ~320 computes) recorre las fechas `asOf` trimestrales del período (`gapFinderExpandWalkForwardDates`), para cada `(asOf, ticker-target)` ensambla en modo point-in-time y corre el MISMO motor puro; un compute `notRated` se cuenta como `skipped` (no escribe fila). Escribe `backtest-result` (unique `(backtestRunId, asOf, companyId)`) con `verdict`+`compositeScore`+`fwdReturn6M/12M/24M`; los retornos realizados los resuelve `GapFinderRealizedReturnService` desde `historical-price` (retorno = close(asOf+N meses)/close(asOf) − 1, `null` si el horizonte no ha madurado — correcto, no bug). El informe de monotonía/spread (`computeBacktestMetrics`, puro) reporta por horizonte las medias de `fwdReturn` de los 5 buckets de veredicto en orden fijo overvalued→undervalued, `isMonotonic` (OBSERVADO, no forzado), `topBottomSpread` (HIGHLY_UNDERVALUED − HIGHLY_OVERVALUED), quintiles de `compositeScore`, y estabilidad por sub-período. Ciclo de vida del `backtest-run` (QUEUED→RUNNING→DONE/FAILED) con `startedAt`/`finishedAt`/`currentStep`; el informe se persiste en `backtest-run.params.report`. Flow `POST /api/gap-finder/backtest/run` (`@Auth('gapFinder.backtestRun.create')`). **Gap conocido**: si un TARGET no tiene precio histórico `≤ asOf` (p.ej. una empresa que sale a bolsa DENTRO del período), el ensamblador lanza `MissingMarketSnapshotError` y el runner marca TODO el run como FAILED en vez de saltar ese `(asOf, target)` como `skipped` — hoy hay que excluir del universo de targets las empresas sin histórico al inicio del período (ver smoke 8.2).

**Pendiente de Fase 2a**: gates de verificación (security-review + judgment-day). El smoke end-to-end con `FMP_API_KEY` real (6.2) está COMPLETADO (2026-07-05): AAPL + 9 peers ingeridos contra BD, caché verificada, evidencia en tasks.md del change.

**Pendiente de Fase 3**: gates de verificación (security-review + judgment-day, bloque 9 — contexto fresco). Smoke end-to-end sobre datos reales de BD dev COMPLETADO (2026-07-05): compute AAPL persiste study + market_share (verdict HIGHLY_OVERVALUED, compositeScore 0.66, peers reales GOOGL/META/MSFT/NVDA/NXT/RIME/SONY/TSM), segundo compute crea un segundo study con delta poblado (atribución "price") sin duplicar market_share. La limitación de Fase 3 de que el modo `asOfDate` salía SIEMPRE `NOT_RATED` (ningún peer tenía feed histórico de precio) **queda LEVANTADA en Fase 3b-i**: con la serie histórica ingerida, los peers llevan su `close` real point-in-time y el compute `asOf` produce veredicto real.

**Pendiente de Fase 3b-i** (`add-gap-finder-historical-price`): gates de verificación (security-review superficie egress FMP precios/market-cap — reusa `FMP_API_KEY`, sin secreto nuevo; judgment-day — bloque 8). Smoke end-to-end real COMPLETADO (2026-07-06): (7.1) backfill 2018-2020 de AAPL + peers vía `ingestHistoricalPriceSeries` (contexto Nest standalone) → 6587 filas, `close`/`market_cap` reales y sanos (AAPL 2020-06-30 = $91,20 split-adjusted, mcap $1,555 T), CERO duplicados en (companyId, priceDate), CERO filas de fin de semana (regla de fecha resuelta), NXT correctamente a 0 filas (IPO 2023, sin fabricar); (7.2) `compute AAPL asOf 2020-06-30` → verdict `FAIRLY_VALUED`, `notRated:false`, peers con precio real (validPeerCount 6-7, ya no cero), snapshot = `priceDate ≤ asOf` más reciente verificado (asOf sábado 06-27 resuelve al viernes 06-26, idéntico a computar 06-26 y distinto de 06-30); (7.3) NXT anotado en `peersWithoutSnapshot` sin precio fabricado, y `marketSnapshot` del llamante (price=500) gana sobre el histórico (verdict vira a `HIGHLY_OVERVALUED`). **Hallazgo del smoke corregido con TDD**: el adaptador pedía el path `/historical-price-eod` (404 en la API real); fix a `/historical-price-eod/full` + fixtures recapturadas del wire real + test de adaptador que fija el path. **Deuda explícita**: `ingestHistoricalPriceSeries` no tiene disparador HTTP (lo tendrá el runner de 3b-ii); `healthcheck()` de `HistoricalPriceProvider` sigue `UNKNOWN` sin runtime (FR-36). El backtesting runner (3b-ii, reutiliza este motor con el feed histórico), la capa de IA, el store macro (Fase 4), el pipeline n8n y los widgets llegan después.

**Pendiente de Fase 3b-ii** (`add-gap-finder-backtest-runner`): gates de verificación (security-review + judgment-day — contexto fresco). Smoke real end-to-end COMPLETADO (2026-07-06): (8.1) backfill `historical-price` 2016-01-01..2024-12-31 (periodEnd 2022 + 24m) del universo → 20 447 filas, cobertura completa por ticker (NXT parcial desde 2023-02-10, IPO), 0 duplicados, 0 filas de finde; (8.2) `POST /gap-finder/backtest/run` (tras conceder `gapFinder.backtestRun.create/.access` por SQL a la cuenta demo — pivot + `d_permissions`, REINICIO del backend para invalidar la caché de cuenta) sobre 9 targets (NXT excluido como target, ver gap del runner arriba), período 2016-2022 QUARTERLY → run `DONE`, `engineVersion 1.1.0`, coverage `{total:252, computed:25, skipped:227}` (227 saltados por `notRated` — vintages históricos escasos, LO ESPERADO), 25 filas `backtest-result` COMPLETAS (verdict+score+3 horizontes maduros), unique `(backtestRunId, asOf, companyId)` respetado, ciclo `DONE` con `startedAt`/`finishedAt`/`params.report`. **(8.3) Resultado de monotonía OBSERVADO — reportado honestamente, NO validación definitiva**: `isMonotonic = FALSE` en los 3 horizontes (el orden de los 5 buckets NO se sostiene). PERO el `topBottomSpread` es positivo y CRECE con el horizonte (6M **+0,071**, 12M **+0,149**, 24M **+0,463**): los buckets EXTREMOS sí ordenan direccionalmente (HIGHLY_UNDERVALUED > HIGHLY_OVERVALUED); el desorden está en el medio (FAIRLY_VALUED anómalamente alto, OVERVALUED n=1 = ruido). Distribución de veredictos MUY desigual y dominada por AAPL: HIGHLY_UNDERVALUED 11, FAIRLY_VALUED 6, HIGHLY_OVERVALUED 4, UNDERVALUED 3, OVERVALUED 1. **Caveats (v1a)**: muestra fina (25 computes rateados, un solo peer group, solo tickers con vintages históricos ricos → mayoría AAPL), sesgo de supervivencia (universo actual, todas supervivientes), benchmark diferido (`sectorReturn12M`/`marketReturn12M` = NULL), y parte forward del baremo NO validada (vintages escasos → 227/252 notRated). **Conclusión**: señal direccional PRELIMINAR (extremos ordenan, spread crece con el horizonte), NO una validación monotónica; el runner y el cálculo de métricas funcionan correctamente — es el baremo el que necesita iterar y una muestra mayor y no sesgada. **Gap del runner detectado**: target sin precio histórico ≤ asOf → `MissingMarketSnapshotError` aborta TODO el run (debería saltar ese corte como `skipped`); workaround hoy = excluir del universo de targets las empresas sin histórico al inicio del período.

**Pendiente de Fase 2b** (`add-gap-finder-fx-normalization`): backfill (8.1 — re-ingesta con `force` de AAPL + peers ya en BD para poblar `fiscalPeriodEnd` + `fx-rate`, requiere `FRED_API_KEY` real), smoke manual end-to-end (9.2, requiere BD viva), gates de verificación (security-review superficie `FRED_API_KEY`+egress nuevo, judgment-day — bloque 10), y `/business-rules:promote` de BR-GAPFINDER-013 tras archivar (bloque 11). **Deuda explícita**: `healthcheck()` sigue en el contrato de `SourceAdapter` (incl. `FxRateProvider`) pero SIN runtime hasta una fase posterior (FR-36, deferral heredado). Fixtures FRED son sintéticas hasta el backfill (8.1) capture las reales. La capa de IA, el store general de series macro (Fase 4), el backtesting runner (3b, que reutiliza este mismo motor con feed histórico de precios de peers), el pipeline n8n y los widgets llegan en fases posteriores.

**Principios heredados del PRD que este esquema materializa**:

- Cada estudio es un **snapshot inmutable** (la evolución se lee comparando estudios).
- El juicio del analista es **dato de primera clase**: toda decisión queda anclada al estudio que la motivó y sigue generando datos después (seguimiento sombra).
- Series **append-only**: vintages de estimaciones (ADR-004), eventos de posición (ADR-011), consumo de IA, snapshots de sentimiento, resultados de backtest.
- **Point-in-time**: `annualFinancial.filingDate` es la fecha de conocimiento público, imprescindible para el backtesting (FR-31).
- El sentimiento **nunca** modifica el valor justo (ADR-005): es contexto ortogonal.

## Módulos (24) por área

### Identidad y datos de análisis (`gap-finder-analysis-data`)

| Módulo | Tabla PRD | Notas |
| --- | --- | --- |
| `company` | `company` (+ ampliación G1) | Identidad estable: ticker único + cik/isin/fiscalYearEnd/reportingCurrency |
| `ticker-history` | `ticker_history` | Cambios de ticker; el histórico cuelga de companyId |
| `peer-group` | `peer_group` | Pivot con metadata: companyId (objetivo) + peerCompanyId (competidor) |
| `annual-financial` | `financials_annual` | Serie 10y; unique (companyId, fiscalYear); filingDate point-in-time; `fiscalPeriodEnd` (Fase 2b) = cierre fiscal exacto, ancla del lookup FX — distinto de filingDate/fiscalYear |
| `analyst-estimate` | `analyst_estimates` | Vintages append-only por estimateDate |
| `market-share` | `market_share` | unique (companyId, peerGroupHash, fiscalYear) |
| `sentiment-snapshot` | `sentiment_snapshot` | Serie 3 niveles; unique (scope, scopeKey, snapshotDate) |
| `fx-rate` | — (nuevo, Fase 2b) | Tipos de cambio point-in-time; unique (baseCurrency, quoteCurrency, rateDate) vía `gf_fx_rate_base_quote_date`; sourcing FRED, aritmética en el motor |
| `historical-price` | — (nuevo, Fase 3b-i) | Serie EOD `close` + `marketCap` por día; unique (companyId, priceDate) vía `gf_historical_price_company_date`; sourcing FMP `/historical-price-eod/full` + `/historical-market-capitalization`; ancla del `marketSnapshot` point-in-time en modo `asOf` |

### Ciclo de vida del estudio (`gap-finder-study-lifecycle`)

| Módulo | Tabla PRD | Notas |
| --- | --- | --- |
| `study-run` | `study_run` | Ejecución observable del pipeline (status + currentStep) |
| `study` | `study` | Snapshot inmutable; fullReport JSONB para el motor de reportes |
| `special-situation` | `special_situation` | Spin-offs, 13D, reestructuraciones |
| `investment-idea` | `investment_idea` | Bandeja de triaje de ideas capturadas |

### Decisión humana y post-mortem (`gap-finder-decision-tracking`, núcleo G4)

| Módulo | Tabla PRD | Notas |
| --- | --- | --- |
| `decision` | `decision` | Tres desenlaces (DISCARD/WAIT/ENTER); comment y priceAtDecision obligatorios; anclada a study |
| `watchlist-item` | `watchlist_item` | Vigilancia de esperas y posiciones |
| `position` | `position` | Abierta por decisión ENTER; taxonomía de salida; alfa dual al cierre |
| `position-event` | `position_event` | Append-only (ENTRY/ADD/TRIM/EXIT); v1 opera entrada+salida únicas |
| `decision-review` | `decision_review` | Seguimiento sombra 6/12/24m; unique (decisionId, horizonMonths) |

### Backtesting (`gap-finder-backtesting-data`, núcleo G9)

| Módulo | Tabla PRD | Notas |
| --- | --- | --- |
| `backtest-run` | `backtest_run` | Identifica engineVersion, universo y período |
| `backtest-result` | `backtest_result` | Walk-forward; unique (backtestRunId, asOf, companyId) |

### IA y fuentes (`gap-finder-ai-operations`)

| Módulo | Tabla PRD | Notas |
| --- | --- | --- |
| `ai-usage` | `ai_usage` | Contabilidad de consumo, append-only |
| `ai-price` | `ai_price` | Tarifario versionado por validFrom |
| `ai-task-config` | `ai_task_config` | Mapa tarea→proveedor/modelo editable sin redeploy |
| `source-registry` | `source_registry` | Registro de adaptadores de fuentes con salud |
| `ingestion-quarantine` | `ingestion_quarantine` | Cuarentena ruidosa de datos rechazados (G3) |

## Convenciones del BC

- Enums en MAYÚSCULAS (convención del proyecto); los valores lowercase del PRD son el contrato del webhook n8n y se mapean en esa frontera (Fase 5).
- Familias decimal: magnitudes absolutas `[18,2]`, múltiplos/ratios/scores `[10,4]`, porcentajes/retornos `[8,4]`, precios `[12,4]`.
- Navegaciones inversas solo composicionales: company→tickerHistory, decision→decisionReviews, position→positionEvents, backtestRun→backtestResults.
- Append-only vía `excludedOperations` (sin update/upsert): analyst-estimate, sentiment-snapshot, position-event, decision-review, backtest-result, ai-usage.
- Índices: prefijo abreviado `gf_` vía `indexName` cuando el nombre generado supere 63 caracteres.
- `hasOAuth: true`, `hasTenant: false` (monousuario), `hasAuditing: true` en todos los módulos.
