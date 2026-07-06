# Proposal: add-gap-finder-backtest-runner

## Why

La Fase 3b-i entregó la fontanería del backtesting: una fuente de precios históricos (`historical-price`) y la resolución point-in-time del snapshot de mercado en el ensamblador (`resolveHistoricalSnapshot`, `priceDate ≤ asOfDate` más reciente). El motor con `asOfDate` YA computa contrafactuales correctos, pero nadie lo ejecuta en serie ni mide si el baremo funciona.

Falta responder la pregunta que justifica todo el BC (criterio DoD del PRD §6b, núcleo G9, FR-31..34): **¿el baremo 1.1.0 ORDENA los retornos futuros?** Es decir, si el motor dijo `HIGHLY_UNDERVALUED` hace años, ¿esas empresas batieron de verdad a las `HIGHLY_OVERVALUED`? Sin un walk-forward que recorra el pasado, compute veredictos con la información disponible en cada corte y los cruce con lo que pasó después, el baremo es una hipótesis sin evidencia.

Esta es la **Fase 3b-ii**: el runner walk-forward + el scoring de retornos realizados + el informe de monotonía/spread. REUTILIZA el motor de producción vía `asOfDate` (ADR-013) — NUNCA una implementación paralela — llamando directamente al ensamblador y al núcleo puro. El alcance v1a es deliberadamente estrecho y **honesto sobre sus límites**: corre sobre el universo ACTUAL (AAPL + ~9 peers, un grupo), es validate-only (sin calibración de umbrales), y reporta sus caveats en voz alta (muestra fina + sesgo de supervivencia → señal PRELIMINAR de ordenación, no validación definitiva). El universo amplio + deslistadas + calibración de umbrales son fases posteriores.

**El criterio de aprobación es honesto por diseño**: el DoD es "los 5 buckets de veredicto ORDENAN sus retornos medios en el período de validación". Si NO ordenan, ese es un hallazgo VÁLIDO que reportar (el baremo necesita iterar) — el runner y el informe NO se construyen para forzar la ordenación. El informe presenta la monotonía OBSERVADA, sea la que sea.

## What Changes

- **`EXTIENDE` el esquema `backtest-run`** con un bloque de estado que ESPEJA `study-run.aurora.yaml`: `status` (enum QUEUED/RUNNING/DONE/FAILED, default QUEUED, indexado), `currentStep` (progreso del walk-forward), `error` (texto libre) y `startedAt`/`finishedAt` (dateTime). Hoy `backtest-run` es solo modelo de datos sin ciclo de vida observable; el runner necesita gestionar RUNNING→DONE/FAILED. Se regenera con `catalyst generate --force` sobre `backtest-run`, CON las guardas del gotcha conocido (el seed se colapsó silenciosamente en la gen de 3b-i: verificar integridad de `gap-finder.seed.ts` tras generar, re-aplicar identidad `row_id` si se cae, rechazar/reparar un seed colapsado).
- **Nueva función pura de generación de fechas** (`engine/shared/functions/`, familia de `gap-finder-compute-peer-group-hash`): expande `periodStart..periodEnd` por `rebalance` (QUARTERLY) a la lista de fechas `asOf` del walk-forward. Sin DI, testeable a mano.
- **Nuevo helper de retorno realizado** (nueva query DSL): dado `companyId` + `asOf` + horizonte (6/12/24m), dos lookups de precio histórico (precio en `asOf`, precio en `asOf+H`, fila más reciente `≤`) → `fwdReturn = price(asOf+H)/price(asOf) − 1`.
- **Nueva calculadora pura `computeBacktestMetrics(rows)`** en `engine/domain` (familia de `calculators/shared/statistics.ts`): media de `fwdReturn` por BUCKET de veredicto (5 niveles — el eje primario del DoD) + quintiles de `compositeScore` (vista continua) + spread top-bottom + estabilidad por subperíodo. Golden-testable con monotonía calculada a mano. NO se embebe en un handler.
- **Nuevo servicio orquestador `BacktestRunner`**: bucle trimestral `asOf` × universo → `assemble` + `computeEngineResult` → escribe una fila `backtest-result` COMPLETA en un solo create (`verdict` + `compositeScore` + `fwdReturn6m/12m/24m`) — todo en el PASADO para 2016-2024, así que NO hace falta un pase de patch posterior. Gestiona el `status` del `backtest-run` (RUNNING→DONE/FAILED). El backfill de `historical-price` debe cubrir `periodStart..periodEnd+24m` para que maduren los horizontes.
- **Nuevo endpoint REST fino** (`POST`) que dispara un run, `@Auth('gapFinder.backtestRun.create')`, INLINE (universo minúsculo ~320 computes). El cron nocturno (NFR-07) que lo envuelve es una fase posterior.
- **Sin bump de `ENGINE_VERSION`**: el motor puro (`engine/domain/compute-engine-result.ts`) NO se toca — el runner lo CONSUME, no lo cambia (contraste explícito con la Fase 2b, que sí bumpeó porque cambió la aritmética).

**Fuera de alcance (Non-Goals)**: los retornos de benchmark (`sectorReturn12m`/`marketReturn12m` quedan NULL en v1a — ver design); el universo amplio + empresas deslistadas (sesgo de supervivencia asumido y reportado); la calibración de umbrales del baremo; el cron nocturno (NFR-07); la validación de la parte FORWARD del baremo (fair-value range, PER fwd) — degrada honestamente en `asOf` por escasez de vintages históricos (PRD línea 385) y NO se valida aquí; cualquier UI del informe.

## Capabilities

### New Capabilities

- `gap-finder-backtesting`: el runner walk-forward (bucle trimestral `asOf` × universo reutilizando el motor de producción vía `asOfDate`), el scoring de retornos realizados (`fwdReturn` a 6/12/24m desde precio histórico point-in-time), la escritura write-once de la fila `backtest-result` completa, y la calculadora pura de métricas de monotonía/spread (media por bucket de veredicto + quintiles de score + spread + estabilidad por subperíodo), expuesto por un endpoint REST fino autenticado.

### Modified Capabilities

- `gap-finder-backtesting-data`: el agregado `backtest-run` gana un bloque de estado del ciclo de vida (status QUEUED/RUNNING/DONE/FAILED indexado, currentStep, error, startedAt/finishedAt) que espeja el de `study-run`, para que la ejecución del run sea observable y gestionable por el runner.

## Business rules affected

- **BR-GAPFINDER-010** (`gap-finder/study`, determinismo + `engineVersion`) — `mantiene`: el runner CONSUME el motor puro tal cual; `engine/domain/` NO cambia y `ENGINE_VERSION` NO se bumpea. El backtest hereda el determinismo del motor.
- **BR-GAPFINDER-013** (`gap-finder/market-share`, FX point-in-time al cierre fiscal) — `mantiene`: el walk-forward aplica la MISMA disciplina point-in-time — el compute en `asOf` usa solo datos `≤ asOf` (`filingDate`, `estimateDate`, `priceDate`), nunca información posterior.
- **BR-GAPFINDER-014** (`gap-finder/historical-price`, snapshot `asOf` resuelto point-in-time con degradación honesta) — `mantiene`: el runner se apoya en `resolveHistoricalSnapshot` y en el backfill de `historical-price`; un target sin precio resoluble degrada a `NOT_RATED` y el runner lo SALTA (skip), nunca fabrica un resultado.

### Nuevas

- BR-GAPFINDER-015 en `gap-finder/backtest-run` — El backtesting ejecuta el MOTOR DE PRODUCCIÓN retrospectivamente vía `asOfDate` (ADR-013): jamás una reimplementación paralela del baremo — llama al mismo ensamblador y al mismo núcleo puro que el flujo en vivo, así que un backtest mide exactamente el baremo que corre en producción. Los resultados de dos runs solo son comparables si comparten `engineVersion` (FR-34): un cambio de pesos o umbrales altera los scores de forma no comparable, por eso cada run registra su `engineVersion` y las métricas se calculan siempre dentro de un mismo run/versión. El retorno realizado se mide DESPUÉS del corte pero NUNCA se realimenta al compute (no look-ahead): el veredicto de un corte usa solo información `≤ asOf`.

## Harness rules applicable

- **HR-FLOWS-001** (blocking) — COMPLY: el endpoint que dispara el run es un flujo hand-written; su dispatch (si lo hubiera) vive en un handler/servicio, no duplicado en transportes. El runner es un servicio de infraestructura del BC (patrón de `token-retention.service.ts`).
- **HR-CODEGEN-001** (blocking) — COMPLY: el bloque de estado de `backtest-run` se declara en el YAML y se regenera con `catalyst generate --force`; el endpoint del runner se declara como `additionalApis` o se registra por barrel-and-spread en el `gap-finder.module.ts` generado (bloque MANUALLY MAINTAINED, patrón del BC).
- **HR-MODULES-001** (blocking) — COMPLY: sin shadow modules; el runner vive dentro del BC gap-finder.
- **HR-MODES-001** (informational) — COMPLY: Solution mode; se consume la arquitectura existente (ensamblador + motor + `historical-price`), no se propone generador ni framework nuevo.

## Impact

- **Nuevo código** (hand-written, TDD): la función pura de generación de fechas walk-forward, el helper de retorno realizado (query DSL sobre `historical-price`), la calculadora pura `computeBacktestMetrics`, el servicio `BacktestRunner`, el endpoint REST fino + su permiso.
- **Código regenerado**: `backtest-run` (bloque de estado) vía `catalyst generate --force`, con verificación de integridad del seed.
- **Sin cambios**: el motor puro (`engine/domain/compute-engine-result.ts` y calculadoras), `ENGINE_VERSION` (sigue `1.1.0`), los goldens del motor, el flujo de estudio en vivo, el esquema `backtest-result` (ya tiene todos los campos que el runner necesita).
- **Egress**: reusa el egress a FMP de `historical-price` (backfill de la ventana `periodStart..periodEnd+24m`); sin fuente nueva ni secreto nuevo (`FMP_API_KEY` ya configurado).
