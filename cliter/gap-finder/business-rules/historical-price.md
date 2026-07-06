---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/historical-price
last_updated: 2026-07-06
keywords:
  - precio histórico
  - historical price
  - snapshot point-in-time
  - point-in-time snapshot
  - asOfDate
  - priceDate
  - close
  - marketCap
  - backtesting
  - fecha resuelta
  - resolved date
paths:
  - cliter/gap-finder/historical-price.aurora.yaml
  - backend/src/@app/gap-finder/historical-price/**
  - backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/fmp-historical-price.adapter.ts
  - backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts
---

# Reglas de GapFinderHistoricalPrice

> **Glosario**:
>
> - **Precio histórico**: cierre (`close`) y, si la fuente lo cubre, `marketCap` de una empresa en un día hábil (`priceDate`), persistido desde FMP para el backtesting point-in-time (Fase 3b).
> - **Snapshot point-in-time**: la foto de mercado usada por el motor en modo `asOfDate`, resuelta desde el precio histórico con `priceDate ≤ asOfDate` más reciente — nunca el precio de hoy.

---

## BR-GAPFINDER-014 — En modo `asOfDate` el snapshot de mercado se resuelve point-in-time desde el precio histórico persistido; sin cobertura degrada, nunca fabrica precio

| Campo     | Valor                                                                              |
| --------- | ------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                              |
| Severidad | `informational`                                                                       |
| Origen    | `openspec/changes/archive/2026-07-06-add-gap-finder-historical-price/proposal.md`     |

### Enunciado

En modo `asOfDate`, el snapshot de mercado (precio `close` y, si existe, `marketCap`) se resuelve point-in-time desde el precio histórico persistido: la fila con `priceDate` MÁS RECIENTE `≤ asOfDate` (día hábil anterior o igual), nunca el precio de hoy. El llamante puede aportar un `marketSnapshot` como override opcional que gana sobre el histórico; sin precio resoluble ni override, el ticker/fecha se anota y degrada honestamente (FR-18), sin fabricar cifra — misma disciplina point-in-time que `BR-GAPFINDER-013` (FX al cierre fiscal). El brazo LIVE (sin `asOfDate`) sigue usando el `ProfileProvider` y nunca consulta `historical-price`.

### Casos exhaustivos

| #   | Escenario                                                                              | Resultado                                                                                             |
| --- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1   | `asOf` con fila de `historical-price` para el target en o antes de esa fecha            | Snapshot resuelto con `price` (de `close`) y `marketCap` de esa fila (D5)                              |
| 2   | El cierre buscado cae en fin de semana/festivo                                          | Se usa la fila `priceDate ≤ asOfDate` MÁS RECIENTE (p.ej. sábado → viernes); la query, no el ensamblador, aplica el `lte` (D4) |
| 3   | Peer con fila histórica resoluble                                                       | Se prioriza sobre el sentinel: snapshot real con `price`/`marketCap` de la fila (D5/D6)                 |
| 4   | Peer SIN fila histórica para esa empresa/fecha                                          | Sentinel `{ price: 0 }`, anotado en `degradation.peersWithoutSnapshot` — nunca precio fabricado (D6)   |
| 5   | Target sin fila histórica resoluble y sin `marketSnapshot` override                     | `MissingMarketSnapshotError` (mapeado a HTTP 400 por `ComputeStudyHandler`)                              |
| 6   | Llamante aporta `marketSnapshot` explícito en modo `asOf`                               | El override GANA: se devuelve directo, cortocircuitando por completo el lookup histórico (D5)          |
| 7   | Modo LIVE (`asOfDate` ausente)                                                          | Usa `ProfileProvider`; nunca consulta `historical-price` (D10); el `marketSnapshot` del llamante no se usa en este brazo |
| 8   | Ticker sin cobertura en la fuente (FMP) durante ingesta de la serie                     | `SourceNotFoundError` degrada honestamente (`degradedReason` anotado, cero filas escritas); el backfill de otros tickers continúa |
| 9   | `close`/`marketCap` recibidos de FMP con más decimales que la escala de columna         | Se redondean con `toFixed` a `decimal(12,4)`/`decimal(18,2)` antes de persistir (evita el overflow de `FieldSchema`) |
| 10  | Re-ingesta de una ventana solapada o con filas repetidas en el mismo batch              | Idempotente por `(companyId, priceDate)` resuelto: dedup contra lo ya persistido y dedup intra-batch (`skippedExistingRows`) |

### Implementa

- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts:252-270` — `resolveTargetSnapshot` (brazo `asOf`): override del llamante primero, si no hay se llama a `resolveHistoricalSnapshot`, y si tampoco resuelve lanza `MissingMarketSnapshotError`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts:295-319` — `resolvePeerSnapshot`: historical primero; sin fila, degrada a `{ price: 0 }` anotado en `degradation.peersWithoutSnapshot`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts:329-353` — `resolveHistoricalSnapshot`: lookup `priceDate ≤ asOfDate` orden `desc`, `limit: 1`; sin fila → `undefined`, nunca fabricado.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.ts:272-286` — brazo LIVE (sin `asOfDate`): `ProfileProvider`, nunca consulta `historical-price`.
- `backend/src/@app/gap-finder/engine/application/engine.errors.ts:23-31` — `MissingMarketSnapshotError`: ahora solo dispara cuando el target NO tiene ni override ni precio histórico resoluble.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts:629-692` — `ingestHistoricalPriceSeries`: backfill dirigido, idempotente por `priceDate` resuelto (`toDateOnly` + `existingDates`/`seenDates`), degrada honestamente ante `SourceNotFoundError` (líneas 636-647).
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts:678,700` — redondeo `toFixed` de `close` (`decimal(12,4)`) y `marketCap` (`decimal(18,2)`) antes de persistir.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts:712-746` — `persistHistoricalPriceRows`: insert masivo con fallback fila-a-fila; una fila mal formada degrada (`degradedRows`) sin abortar el resto de la serie.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/fmp-historical-price.adapter.ts:37-56` — `getPriceSeries`: dos descargas (`/historical-price-eod/full` + `/historical-market-capitalization`) fusionadas por fecha en el mapper.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/mappers/fmp-historical-price.mapper.ts:14-29` — `mapFmpHistoricalPrices`: merge por `date`; una fecha sin cobertura de market cap mapea a `marketCap: undefined`, nunca a una cifra fabricada.

### Tests

- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:360` — `'resolves the TARGET market snapshot from historical-price (priceDate ≤ asOfDate) when no caller override is given (D5)'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:384` — `'a Saturday asOfDate resolves via priceDate ≤ asOfDate — the mock DB query itself enforces the business-day rule (D4), the assembler just forwards it'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:404` — `'does NOT reject asOfDate without a marketSnapshot when a historical price is resolvable — relaxes Fase 3 D2 (D5)'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:414` — `'still throws MissingMarketSnapshotError when the target has NEITHER an override NOR a resolvable historical price (D5)'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:290` — `'uses the caller-provided market snapshot as an OVERRIDE — it wins over historical price and short-circuits the lookup entirely (D5)'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:421` — `'a peer with a historical-price row resolves a REAL snapshot instead of degrading (D5/D6)'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:437` — `'a peer with NO historical-price row is annotated in peersWithoutSnapshot — the sentinel {price:0} is a flag, never a fabricated price (D6)'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:453` — `'queries historical-price scoped by the PEER company id, not the target (D4)'`.
- `backend/src/@app/gap-finder/engine/application/engine-input.assembler.spec.ts:476` — `'the live path (no asOfDate) never queries historical-price — the ProfileProvider stays the only live source (D10)'`.
- `backend/src/@app/gap-finder/engine/application/compute-study.handler.spec.ts:464` — `'maps MissingMarketSnapshotError to 400 (asOfDate with no historical price and no override, add-gap-finder-historical-price D5)'`.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/mappers/fmp-historical-price.mapper.spec.ts:15` — `'aligns marketCap BY DATE from the separate market-cap series (D7)'`.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/mappers/fmp-historical-price.mapper.spec.ts:33` — `'leaves marketCap undefined for a priceDate the market-cap series does not cover (D7 — no fabrication)'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:795` — `'resolves the series via getPriceSeries and persists idempotent by (companyId, priceDate) (4.1)'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:840` — `'re-ingesting an overlapping window does NOT duplicate rows — dedup by the RESOLVED priceDate against what is already persisted (D8 lesson)'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:895` — `'a ticker with no coverage degrades honestly — typed error annotated, ZERO rows fabricated (D5/FR-18)'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:917` — `'rounds a close price with more than 4 decimals before persisting instead of letting the raw float escape (FieldSchema decimal(12,4))'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:941` — `'rounds a marketCap with more than 2 decimals before persisting; a null/undefined marketCap passes through untouched'`.
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:958` — `'a row whose persist rejects is skipped+counted while the rest of the series still persists (per-row fallback after a rejected batch, honest-degrade)'`.

### Reglas relacionadas

- **BR-GAPFINDER-013** — misma disciplina point-in-time (fila más reciente `≤` fecha, nunca dato posterior, nunca fabricado), aplicada aquí al precio en vez de al FX.
- **BR-GAPFINDER-004** — el modo `asOf` es contrafactual: el snapshot resuelto no persiste en el `study`, solo alimenta el cálculo puntual (inmutabilidad del estudio).
- **FR-18** (principio de degradación honesta, transversal al BC — no lleva ID de catálogo): toda ausencia de precio resoluble se anota (`peersWithoutSnapshot`, `degradedReason`, `degradedRows`), nunca se fabrica una cifra sustituta.

