---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/market-share
last_updated: 2026-07-06
keywords:
  - cuota de mercado
  - market share
  - peerGroupHash
  - grupo de comparables
  - peer group
  - composición del grupo
  - group composition
  - revenueSharePct
  - serie 5 años
  - 5-year series
paths:
  - cliter/gap-finder/market-share.aurora.yaml
  - backend/src/@app/gap-finder/market-share/**
  - backend/src/@app/gap-finder/engine/domain/calculators/market-share.ts
  - backend/src/@app/gap-finder/engine/shared/functions/gap-finder-compute-peer-group-hash.function.ts
---

# Reglas de GapFinderMarketShare

> **Glosario**:
>
> - **Cuota de mercado**: participación de ingresos de la empresa dentro de su peer group para un año fiscal (`revenueSharePct`), calculada como `ingresos_empresa / Σ ingresos_peers`.
> - **`peerGroupHash`**: huella estable de la composición del grupo de comparables (hash de los tickers activos ordenados). Dos series solo son comparables si comparten hash.

---

## BR-GAPFINDER-011 — La cuota de mercado solo es comparable dentro del mismo peerGroupHash; el motor calcula el hash como huella de la composición ordenada del grupo

| Campo     | Valor                                                                   |
| --------- | ----------------------------------------------------------------------- |
| Estado    | `active`                                                                |
| Severidad | `informational`                                                        |
| Origen    | `openspec/changes/archive/2026-07-06-add-gap-finder-engine/proposal.md` |

### Enunciado

Dos series de `revenueSharePct` (o dos estudios) solo son comparables si comparten `peerGroupHash`: el motor calcula ese hash como sha1 de los tickers de peers ACTIVOS, normalizados a mayúsculas y ordenados alfabéticamente — el mismo conjunto en distinto orden produce el mismo hash, y cualquier cambio en la composición (alta o baja de un peer) produce un hash distinto.

### Casos exhaustivos

| #   | Escenario                                                                 | Resultado                                                                         |
| --- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1   | Mismo conjunto de peers, distinto orden de inserción                      | Mismo `peerGroupHash` (estabilidad ante orden)                                     |
| 2   | Un peer deja de estar activo (o se añade uno nuevo)                       | El `peerGroupHash` cambia (sensibilidad a la composición)                          |
| 3   | Tickers en distinto casing (`'aapl'` vs `'AAPL'`)                         | Se normalizan a mayúsculas antes de hashear ⇒ mismo hash                            |
| 4   | Se recomputa un estudio y ya existe una fila `market_share` para `(companyId, peerGroupHash, fiscalYear)` | `find-or-create`: no se duplica la fila (`persistMarketShare`)                     |
| 5   | `computeStudyDelta` compara dos estudios cuyo `peerGroupHash` difiere     | `comparable: false` y atribución `COMPOSITION_CHANGED`, con prioridad sobre cualquier otra causa (precio o fundamentales) |
| 6   | Hash resultante frente a la columna `peerGroupHash` (`varchar(64)`)      | sha1 hex = 40 caracteres, cabe sin truncar                                          |

### Implementa

- `backend/src/@app/gap-finder/engine/shared/functions/gap-finder-compute-peer-group-hash.function.ts:12-16` — `gapFinderComputePeerGroupHash`: sha1 hex de los tickers en mayúsculas, ordenados y unidos por coma.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts:70-72` — el hash se calcula únicamente sobre los tickers de los peers ACTIVOS (`findActivePeerCompanyIds` + `peerGroupHash = gapFinderComputePeerGroupHash(...)`).
- `backend/src/@app/gap-finder/engine/application/compute-study.handler.ts:358-390` — `persistMarketShare`: find-or-create por `(companyId, peerGroupHash, fiscalYear)`, un recompute nunca duplica una fila.
- `backend/src/@app/gap-finder/engine/domain/calculators/study-delta.ts:32-41` — `computeStudyDelta`: un `peerGroupHash` distinto entre snapshots fuerza `comparable: false` y atribución `COMPOSITION_CHANGED` antes de evaluar precio o fundamentales.

### Tests

- `backend/src/@app/gap-finder/engine/shared/functions/gap-finder-compute-peer-group-hash.function.spec.ts:5-10` — `'is stable across insertion order (spec scenario: hash stability)'`.
- `backend/src/@app/gap-finder/engine/shared/functions/gap-finder-compute-peer-group-hash.function.spec.ts:12-17` — `'changes when a peer leaves the composition (spec scenario: hash sensitivity)'`.
- `backend/src/@app/gap-finder/engine/shared/functions/gap-finder-compute-peer-group-hash.function.spec.ts:19-25` — `'produces the sha1 hex of the sorted, comma-joined tickers (hand-pinned against node crypto)'`.
- `backend/src/@app/gap-finder/engine/shared/functions/gap-finder-compute-peer-group-hash.function.spec.ts:27-31` — `'normalizes ticker case so AAPL and aapl produce the same composition'`.
- `backend/src/@app/gap-finder/engine/shared/functions/gap-finder-compute-peer-group-hash.function.spec.ts:33-35` — `'fits the market_share.peerGroupHash column (varchar 64): sha1 hex is 40 chars'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:162-167` — `'computes peerGroupHash as sha1 of the sorted active peer tickers'`.
- `backend/src/@app/gap-finder/engine/application/compute-study.handler.spec.ts:245-257` — `'persists the market_share rows for the years with data'` y `'is idempotent: skips creating a market_share row that already exists for the hash+year'`.

### Reglas relacionadas

- **BR-GAPFINDER-010** — `engineVersion` (parámetros del baremo) y `peerGroupHash` (composición de peers) son los dos ejes independientes de comparabilidad entre estudios; ninguno de los dos es suficiente por sí solo.

---

## BR-GAPFINDER-013 — La comparación multi-divisa usa una divisa común configurable con FX al cierre fiscal; sin cobertura se degrada, nunca se fabrica una tasa

| Campo     | Valor                                                                              |
| --------- | ------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                              |
| Severidad | `informational`                                                                       |
| Origen    | `openspec/changes/archive/2026-07-06-add-gap-finder-fx-normalization/proposal.md`     |

### Enunciado

La comparación multi-divisa de cuota de mercado (§7, BR-GAPFINDER-011) se hace en una divisa común configurable (`COMPARISON_CURRENCY`, USD por defecto): cada ingreso se convierte por su tipo de cambio AL CIERRE FISCAL de ese ejercicio (día hábil más reciente con `rateDate ≤` fecha, nunca la tasa de hoy sobre un dato histórico — misma disciplina point-in-time que `asOfDate`), tomando la divisa del estado financiero de `annual-financial.reportedCurrency` y no de `company.reportingCurrency` (que en ADRs es la divisa de cotización, no la de reporte). Una divisa sin cobertura en la fuente FX (FRED) DEGRADA el cálculo o la ingesta y se anota — jamás se fabrica una tasa (FR-18).

### Casos exhaustivos

| #   | Escenario                                                                                       | Resultado                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| 1   | Peer reporta en una divisa distinta con cobertura FRED (p.ej. EUR)                              | Se convierte `revenue · fxRate` a la divisa común y se suma normalizado en el denominador                          |
| 2   | Divisa de un peer sin serie en `FRED_FX_SERIES`, o sin observación con `rateDate ≤` fecha        | El peer queda excluido de ese año (`fxRate` `undefined`) y se anota en `degradation.pointsWithoutFxRate`; nunca se le asigna `fxRate = 1` por defecto |
| 3   | El propio target no tiene `fxRate` resoluble ese año                                            | `revenueSharePct: null` con `reason: 'target has no resolvable FX rate for this fiscal year'`                      |
| 4   | El cierre fiscal (`fiscalPeriodEnd`) cae en fin de semana o festivo                              | Se usa la tasa del día hábil más reciente con `rateDate ≤ fiscalPeriodEnd` (FRED no publica esos días)             |
| 5   | Modo `asOfDate` (backtesting)                                                                    | El cutoff de búsqueda es `min(fiscalPeriodEnd, asOfDate)`; nunca se resuelve una tasa publicada después de `asOfDate` |
| 6   | Empresa ADR (p.ej. SONY/TSM) con `company.reportingCurrency` de cotización distinto de su divisa contable | Se usa `annual-financial.reportedCurrency` de la fila, no `company.reportingCurrency`, como divisa a convertir      |
| 7   | La divisa del row ya es igual a `comparisonCurrency`                                             | `fxRate = 1` por short-circuit, sin ninguna consulta a `fx-rate` (cero round-trips a base de datos)                |
| 8   | Ingestión de grupo: un par `(currency, fiscalPeriodEnd)` no tiene cobertura en FRED               | El par degrada honestamente (`FxDegradedPair` anotado), el resto del grupo se ingiere igualmente (FR-18)           |
| 9   | Re-ingesta del mismo par tras un cierre fiscal en fin de semana                                  | Idempotente: la clave de deduplicación es el `rateDate` YA RESUELTO por la fuente, no `fiscalPeriodEnd`, evitando duplicar filas `fx-rate` |

### Implementa

- `backend/src/@app/gap-finder/engine/domain/calculators/market-share.ts:33-40` — target sin `fxRate` resoluble ⇒ `revenueSharePct: null`, nunca se asume `fxRate = 1` por defecto.
- `backend/src/@app/gap-finder/engine/domain/calculators/market-share.ts:44-50` — solo entran al denominador los peers con `revenue` Y `fxRate` definidos ese año fiscal.
- `backend/src/@app/gap-finder/engine/domain/calculators/market-share.ts:61-67` — `peerRevenueSum` se acumula como `peer.revenue * peer.fxRate`, y `revenueSharePct` usa `revenue * targetFxRate`: toda la aritmética ocurre ya en la divisa común.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts:74-76` — `comparisonCurrency` se lee de `ConfigService.get('COMPARISON_CURRENCY', 'USD')` y se normaliza a mayúsculas.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts:310-320` — la divisa autoritativa es `row.reportedCurrency` (con `company.reportingCurrency` solo como fallback para filas antiguas) antes de llamar a `resolveFxRate`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts:355-389` — `resolveFxRate`: short-circuit a `1` en mismo-currency; `cutoff = min(fiscalPeriodEnd, asOfDate)`; lookup `rateDate ≤ cutoff` ordenado desc, `limit 1`; sin fila ⇒ `undefined` (nunca fabricado).
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts:321-326` — sin `fxRate` y divisa distinta de `comparisonCurrency` ⇒ se anota en `degradation.pointsWithoutFxRate`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts:419-511` — `resolveGroupFxRates`: paso de grupo tras ingerir target+peers, deduplicado por `(currency, fiscalPeriodEnd)`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts:496-503` — el `catch` de `fxRateProvider.getFxRate` empuja a `degraded`, nunca fabrica una tasa (D5/FR-18).
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts:522-533` — `distinctFxPairs`: la base del par es `reportedCurrency` (fallback a `company.reportingCurrency` solo si falta), D10/7B.5.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fred/fred.adapter.ts:35-43` — solo sirve `quote === 'USD'`; una divisa sin serie en `FRED_FX_SERIES` lanza `SourceNotFoundError` (nunca inventa una tasa).
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fred/mappers/fred-fx.mapper.ts:60-71` — filtra observaciones marcadas `"."`, toma la más reciente con `date ≤ onOrBefore`, e invierte `1 / valor` cuando la dirección de la serie es `FOREIGN_PER_USD`.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/mappers/fmp-annual-financials.mapper.ts:109` — captura `reportedCurrency` de la fuente (`income.reportedCurrency`) al construir la fila canónica, la base del amendment D10.

### Tests

- `backend/src/@app/gap-finder/engine/domain/calculators/market-share.spec.ts:106` — `'sums peer revenue AS revenue · fxRate in the common currency — a EUR peer no longer distorts by raw magnitude'`.
- `backend/src/@app/gap-finder/engine/domain/calculators/market-share.spec.ts:144` — `'excludes a peer that has revenue but NO fxRate for that year — annotated, no synthetic rate used'`.
- `backend/src/@app/gap-finder/engine/domain/calculators/market-share.spec.ts:176` — `'yields revenueSharePct: null with a reason when the TARGET itself has revenue but no fxRate for that year'`.
- `backend/src/@app/gap-finder/engine/domain/calculators/market-share.spec.ts:200` — `'a same-currency point with fxRate 1 behaves exactly like the pre-FX formula (backward-compatible arithmetic)'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:364` — `'sources currency from the annual-financial row reportedCurrency, NOT company.reportingCurrency — the D10 amendment for ADRs'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:435` — `'resolves the fxRate for a foreign-currency peer via the MOST RECENT rateDate ≤ fiscalPeriodEnd'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:465` — `'a weekend fiscal close still resolves via ≤ — the assembler does not require an exact date match'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:483` — `'composes asOfDate with fiscal close — the lookup cutoff is min(fiscalPeriodEnd, asOfDate), never a later date'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:512` — `'a point with no resolvable fxRate is threaded WITHOUT one — no fabricated rate, and it is annotated (D5/FR-18)'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:553` — `'reads COMPARISON_CURRENCY from config (default USD)'`.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fred/mappers/fred-fx.mapper.spec.ts:56` — `'FOREIGN_PER_USD series are INVERTED — rate = 1 / wire value'`.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fred/mappers/fred-fx.mapper.spec.ts:69` — `'skips the literal "." missing-day marker and picks the most recent VALID observation ≤ date'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:576` — `'re-ingest across a weekend fiscal close is idempotent — dedup keys off the RESOLVED rateDate, not fiscalPeriodEnd (D6 regression)'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:649` — `'a currency without FX coverage degrades honestly — no fabricated rate, the run still completes (D5/FR-18)'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:675` — `'keys off the annual-financial row reportedCurrency, NOT company.reportingCurrency — an ADR peer (company=USD) whose statements are in JPY resolves the JPY pair (D10, 7B.5)'`.

### Reglas relacionadas

- **BR-GAPFINDER-011** — la comparabilidad por `peerGroupHash` es ortogonal a esta regla: dos series solo son comparables si además de compartir hash comparten la misma disciplina de conversión FX.
- **BR-GAPFINDER-010** — un cambio en la aritmética de conversión (`revenue · fxRate`) altera el resultado numérico de `revenueSharePct`, por lo que exige subir `engineVersion` como cualquier otro cambio de baremo.
- **FR-18** (principio de degradación honesta, transversal al BC — no lleva ID de catálogo): toda ausencia de cobertura FX se anota (`degradation.pointsWithoutFxRate`, `FxDegradedPair`), nunca se fabrica un valor sustituto.

