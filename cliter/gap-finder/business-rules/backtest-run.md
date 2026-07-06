---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/backtest-run
last_updated: 2026-07-06
keywords:
  - backtesting
  - backtest run
  - walk-forward
  - monotonía
  - monotonicity
  - spread
  - engineVersion
  - asOfDate
  - no look-ahead
  - retorno realizado
  - realized return
paths:
  - cliter/gap-finder/backtest-run.aurora.yaml
  - cliter/gap-finder/backtest-result.aurora.yaml
  - backend/src/@app/gap-finder/backtest/application/backtest-runner.service.ts
  - backend/src/@app/gap-finder/engine/domain/calculators/backtest-metrics.ts
---

# Reglas de GapFinderBacktestRun

> **Glosario**:
>
> - **Backtest walk-forward**: reejecución del motor de producción sobre cortes trimestrales pasados (`asOfDate`) para medir si el baremo ordena los retornos futuros (criterio O7, §6b — monotonía + spread, NO alfa).
> - **No look-ahead**: el veredicto de un corte se computa solo con información `≤ asOf`; el retorno realizado se mide después pero jamás se realimenta al cómputo.

---

## BR-GAPFINDER-015 — El backtesting ejecuta el motor de producción vía `asOfDate` (nunca reimplementación); comparable solo dentro de la misma `engineVersion`; sin look-ahead

| Campo     | Valor                                                                             |
| --------- | ---------------------------------------------------------------------------------- |
| Estado    | `active`                                                                          |
| Severidad | `informational`                                                                   |
| Origen    | `openspec/changes/archive/2026-07-06-add-gap-finder-backtest-runner/proposal.md`  |

### Enunciado

El backtesting reejecuta el MOTOR DE PRODUCCIÓN retrospectivamente vía `asOfDate` (ADR-013): `BacktestRunner` llama al mismo `assembler.assemble` + `computeEngineResult` que usa el flujo en vivo, jamás una reimplementación paralela del baremo — así un backtest mide exactamente lo que corre en producción, nunca una aproximación. Los resultados de dos runs solo son comparables si comparten `engineVersion` (FR-34): cada run la registra y `computeBacktestMetrics` se calcula siempre dentro de un mismo run/versión, nunca mezclando filas de dos versiones del baremo. El retorno realizado se mide DESPUÉS del corte pero NUNCA se realimenta al cómputo del veredicto (no look-ahead): el motor decide con información `≤ asOf` y solo entonces, ya fijado el veredicto, se resuelve `fwdReturn*` desde precios posteriores. Un corte no computable (`NOT_RATED`, o target sin precio histórico resoluble `≤ asOf`) se SALTA (`coverage.skipped`), nunca hace fallar el run entero; un horizonte de retorno no cubierto por el backfill degrada a `NULL` (misma disciplina de degradación honesta que `BR-GAPFINDER-013`/`BR-GAPFINDER-014`), nunca fabrica una cifra.

### Casos exhaustivos

| #   | Escenario                                                                                          | Resultado                                                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Corte `asOf` computable (empresa con snapshot y datos resolubles `≤ asOf`)                          | Se escribe UNA fila `backtest-result` completa (`verdict` + `compositeScore` + `fwdReturn6M/12M/24M`) en un único `create`     |
| 2   | Corte con resultado `NOT_RATED` (p.ej. pocos peers)                                                  | SKIP: no se escribe fila, `coverage.skipped` +1, el run sigue y llega a `DONE`                                                 |
| 3   | Target sin precio resoluble en `asOf` (`MissingMarketSnapshotError`, p.ej. IPO dentro de la ventana de backtest) | SKIP igual que `NOT_RATED`: el corte no se escribe, el loop continúa con los demás cortes/tickers, el run llega a `DONE`, NUNCA `FAILED` |
| 4   | `CompanyNotIngestedError` (ticker nunca ingerido)                                                    | Propaga y hace FALLAR el run entero (NO es skip): es asOf-independiente — se repetiría idéntico en cada corte de ese ticker, señal de un ticker mal escrito o de ingesta pendiente, no un gap de datos puntual |
| 5   | Error real de infraestructura durante el loop (p.ej. el `create` del resultado rechaza)              | El run transiciona a `FAILED` con `error` poblado y el error se relanza — nunca se traga                                       |
| 6   | El precio del propio `asOf` no resuelve para el cálculo de retorno realizado                        | Los tres `fwdReturn6M/12M/24M` = `NULL`; los lookups de horizonte ni se intentan (no hay denominador)                          |
| 7   | Un horizonte concreto (p.ej. 24M) cae fuera del backfill (fecha futura, empresa deslistada, o fuera de la ventana de frescura de 7 días) | Ese `fwdReturn*M` = `NULL`, nunca fabricado; los demás horizontes cubiertos sí se rellenan con normalidad                     |
| 8   | Dos runs con `engineVersion` distinta                                                                | No comparables: el `report`/`computeBacktestMetrics` de un run nunca mezcla filas de otro run/versión (FR-34)                  |
| 9   | `rebalance` no soportado (distinto de `QUARTERLY`), o rango vacío/invertido (`periodEnd < periodStart` o sin trimestre dentro) | 400 `BadRequestException` ANTES de crear el `backtest-run` — ningún registro queda persistido                                 |
| 10  | Los 5 buckets de veredicto no ordenan de forma monótona en los retornos realizados observados        | `computeBacktestMetrics` reporta `isMonotonic: false` fielmente — nada fuerza, reordena ni suaviza el resultado                |

### Implementa

- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.ts:187-199` — `runWalkForward`: `assemble` + `computeEngineResult` primero (orden que garantiza no-look-ahead); `MissingMarketSnapshotError` se atrapa y cuenta como skip.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.ts:201-204` — `result.notRated` también es SKIP (`coverage.skipped`), no error.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.ts:206-222` — `resolveHorizons` se llama SOLO después de fijado el veredicto (no-look-ahead); el `create` del `backtest-result` incluye `verdict` + `compositeScore` + los tres `fwdReturn*`.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.ts:70-146` — ciclo de vida `main()`: `QUEUED` → `RUNNING` → `DONE` (éxito, `params.report`) / `FAILED` (`catch` con `error` poblado y `throw error` — cualquier error que NO sea `MissingMarketSnapshotError` propaga y falla el run, incluido `CompanyNotIngestedError`).
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.ts:244-262` — `buildReport`: `engineVersion: ENGINE_PARAMETERS.version` fijo del run, `computeBacktestMetrics` una vez por horizonte sobre las mismas filas escritas.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.ts:271-296` — `assertValidRequest`: 400 estructural (tickers/periodStart/periodEnd) antes de crear el run.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.ts:310-339` — `expandWalkForwardDatesOrThrow`: `UnsupportedRebalanceCadenceError` → 400; rango sin fechas walk-forward (`[]`) → 400, ambos antes de `createBacktestRunHandler.main`.
- `backend/src/@app/gap-finder/backtest/application/gap-finder-realized-return.service.ts:50-55` — `resolveHorizons`: si el precio de `asOf` no resuelve, los tres horizontes son `NULL` y ni se intentan los lookups forward.
- `backend/src/@app/gap-finder/backtest/application/gap-finder-realized-return.service.ts:74-88` — `resolveReturn`: `fwdReturn = forwardPrice.close / asOfClose − 1`, solo si `isForwardPriceCovered`.
- `backend/src/@app/gap-finder/backtest/application/gap-finder-realized-return.service.ts:27` y `:100-119` — `MAX_FORWARD_STALENESS_DAYS = 7`; `isForwardPriceCovered` exige fila estrictamente posterior a `asOf` y dentro de la ventana de 7 días del horizonte.
- `backend/src/@app/gap-finder/engine/domain/calculators/backtest-metrics.ts:87-99` — `checkMonotonic`: reporta el orden OBSERVADO, nunca lo fuerza.
- `backend/src/@app/gap-finder/engine/domain/calculators/backtest-metrics.ts:165-176` — `computeBacktestMetrics`: pura, horizonte-agnóstica, sin I/O.
- `backend/src/@app/gap-finder/engine/shared/functions/gap-finder-expand-walk-forward-dates.function.ts:36-64` — `gapFinderExpandWalkForwardDates`: solo `QUARTERLY`; rango invertido/vacío → `[]` (el caller decide si es error).
- `backend/src/@app/gap-finder/engine/application/engine.errors.ts:8-13` — `CompanyNotIngestedError` (asOf-independiente, no atrapado por el runner).
- `backend/src/@app/gap-finder/engine/application/engine.errors.ts:23-31` — `MissingMarketSnapshotError` (asOf-dependiente, sí atrapado como skip).
- `backend/src/@api/gap-finder/backtest/controllers/gap-finder-run-backtest.controller.ts:16-36` — transporte REST fino (`@Auth('gapFinder.backtestRun.create')`), delega el ciclo de vida completo al runner sin lógica propia.
- `cliter/gap-finder/backtest-run.aurora.yaml` (campos `engineVersion`, `status` enum `QUEUED|RUNNING|DONE|FAILED`, `currentStep`, `error`) y `cliter/gap-finder/backtest-result.aurora.yaml` (`fwdReturn6m/12m/24m` `decimal` nullable) — modelo de datos que sostiene la regla.

### Tests

- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:82` — `'calls assembler.assemble + computeEngineResult directly for each (asOf, ticker) — NOT ComputeStudyHandler'`.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:104` — `'a notRated result is a SKIP: no backtest-result row is written and the run still reaches DONE'`.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:120` — `'a computable cut writes ONE COMPLETE backtest-result row in a single create (verdict + compositeScore + fwdReturn6M/12M/24M)'`.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:146` — `'a target unpriceable at asOf (MissingMarketSnapshotError — e.g. a company that IPO'd INSIDE the backtest window) is a SKIP: the cut is not written, the loop continues to the other cuts, and the run still reaches DONE'`.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:170` — `'creates the run QUEUED with startedAt set, then transitions to RUNNING before computing'`.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:204` — `'on success, transitions to DONE with finishedAt and persists the report under params.report'`.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:227` — `'scopes the report to the run engineVersion (FR-34) — a single run, single version'`.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:239` — `'on an infrastructure error, transitions to FAILED with the error populated and rethrows'` (mismo camino de código cubre `CompanyNotIngestedError`: solo `MissingMarketSnapshotError` está atrapado como skip; cualquier otro error — incluido `CompanyNotIngestedError` — sigue esta rama `throw`).
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:263` — `'computes the verdict/compositeScore BEFORE reading any post-asOf realized-return price'` (describe: `'no-look-ahead (5.3, BR-GAPFINDER-015)'`).
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:299` — `'rejects with a BadRequestException and creates NO run record'` (describe: `'unsupported rebalance cadence — rejected at the door (FIX 3)'`).
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:315` — `'an inverted period (periodEnd < periodStart) rejects with a BadRequestException and creates NO run record'`.
- `backend/src/@app/gap-finder/backtest/application/backtest-runner.service.spec.ts:328` — `'a period with no quarter-end inside it (zero walk-forward dates) rejects with a BadRequestException and creates NO run record'`.
- `backend/src/@app/gap-finder/backtest/application/gap-finder-realized-return.service.spec.ts:52` — `'resolves fwdReturn6M/12M/24M from two point-in-time prices each, hand-computed'`.
- `backend/src/@app/gap-finder/backtest/application/gap-finder-realized-return.service.spec.ts:85` — `'Case A (staleness bug repro): a forward lookup that resolves to a STALE pre-existing row (>7 days before the horizon) degrades to NULL, never a fabricated return'`.
- `backend/src/@app/gap-finder/backtest/application/gap-finder-realized-return.service.spec.ts:110` — `'Case B (normal, covered): a forward row a few days before the horizon (within the staleness window) resolves to a real, hand-computed return'`.
- `backend/src/@app/gap-finder/backtest/application/gap-finder-realized-return.service.spec.ts:125` — `'a missing asOf price degrades ALL horizons to NULL and skips the horizon lookups entirely'`.
- `backend/src/@app/gap-finder/engine/domain/calculators/backtest-metrics.spec.ts:52` — `'reports isMonotonic true when the 5 buckets order ascending HIGHLY_OVERVALUED -> HIGHLY_UNDERVALUED'`.
- `backend/src/@app/gap-finder/engine/domain/calculators/backtest-metrics.spec.ts:153` — `'reports the disordered per-bucket means EXACTLY as hand-computed — no smoothing, reordering, or reweighting'`.
- `backend/src/@app/gap-finder/engine/domain/calculators/backtest-metrics.spec.ts:163` — `'reports isMonotonic false — the dip at UNDERVALUED is a valid finding, not corrected'`.
- `backend/src/@app/gap-finder/engine/shared/functions/gap-finder-expand-walk-forward-dates.function.spec.ts:53` — `'an inverted range (periodEnd before periodStart) produces an empty array, not a throw'`.
- `backend/src/@app/gap-finder/engine/shared/functions/gap-finder-expand-walk-forward-dates.function.spec.ts:65` — `'rejects an unsupported rebalance cadence with a typed error'`.

### Reglas relacionadas

- **BR-GAPFINDER-010** — determinismo/`engineVersion`: base de por qué las métricas solo se calculan dentro de un mismo run/versión.
- **BR-GAPFINDER-013** — misma disciplina point-in-time aplicada al FX de cierre fiscal (fila más reciente `≤` fecha, nunca dato posterior, nunca fabricado).
- **BR-GAPFINDER-014** — misma disciplina point-in-time aplicada al precio de mercado en modo `asOf`; el backtesting reutiliza exactamente ese mecanismo de resolución.
- **FR-18** (principio de degradación honesta, transversal al BC — sin ID de catálogo): un corte o un horizonte sin dato resoluble se anota (`coverage.skipped`, `fwdReturn*: null`), nunca se fabrica una cifra sustituta.

