# Proposal: add-gap-finder-historical-price

## Why

La Fase 3 dejó el ensamblador con dos agujeros en el modo `asOfDate` (backtesting, FR-31 / ADR-013) porque el BC no tiene ninguna fuente de precios históricos:

- **El target exige que el llamante traiga el `marketSnapshot`** (regla D2 de Fase 3, `MissingMarketSnapshotError`): sin feed histórico, la única forma de no filtrar el precio de hoy en un cálculo contrafactual era obligar al llamante a aportarlo. Es una carga que hace el backtesting inusable en la práctica (¿de dónde saca el llamante 500 precios históricos, uno por fecha de walk-forward?).
- **Los peers se cablean a `{ price: 0 }`** en modo `asOf` (`resolvePeerSnapshot`): como no hay feed, TODOS los peers degradan a precio cero y se anotan en `peersWithoutSnapshot`. El resultado documentado hoy: un compute con `asOfDate` sobre datos reales siempre da `NOT_RATED` porque ningún peer tiene precio (CONTEXT.md, limitación de Fase 3, "no bug").

Esta es la **fontanería fundacional del backtesting** (Fase 3b-i): una fuente de precios históricos + la resolución point-in-time del snapshot de mercado en el ensamblador. Arregla el cómputo `asOf` EN GENERAL — no solo para el backtester futuro, sino para cualquier compute contrafactual de hoy. Un precio histórico de base de datos es point-in-time correcto por construcción (nunca es el precio de hoy), así que el snapshot del llamante deja de ser obligatorio y pasa a ser un **override opcional**.

El **runner de walk-forward + scoring + informe de monotonicidad** son la Fase 3b-ii, un change SEPARADO posterior — FUERA DE ALCANCE aquí. Esta fase se sostiene sola: entrega la fuente y la resolución del snapshot, nada más.

## What Changes

- **Nuevo puerto `HistoricalPriceProvider`** en `sources/infrastructure/ports/`, con su token Symbol, reutilizando la capacidad `CAPABILITY.QUOTES` YA declarada (sin implementar) en `source-adapter.port.ts`. Contrato: `getPriceSeries(ticker, from, to)` — una descarga de serie persistida de una vez es más eficiente para hacer backfill de un rango de fechas (el ensamblador lee filas-punto de la base de datos, no llama al puerto). Nuevo modelo canónico `CanonicalHistoricalPrice` en `sources/domain/models`.
- **Nuevo adaptador FMP de precios históricos** sobre la API `/stable` (mismo cliente `FmpHttpClient`, `?symbol=`): clon 1:1 del patrón de resiliencia de 2b (inerte sin `FMP_API_KEY`, backoff exponencial en 429/5xx, mapeo a los errores tipados `SourceRateLimitedError`/`SourceNotFoundError`/`SourceDownError`). FMP gana la capacidad `QUOTES`; ninguna otra fuente cambia.
- **Nuevo agregado `historical-price`** (vía `catalyst generate`): `companyId` (id FK — identidad por empresa, consistente con `annual-financial` que ya keyea por `companyId`), `priceDate` (date), `close` (decimal familia precio `[12,4]` como `study.price`), `marketCap` (decimal `[18,2]` nullable — magnitud financiera), `source` (varchar 64), `ingestedAt` (dateTime). Índice único compuesto `(companyId, priceDate)` con `indexName` ≤ 63 chars.
- **`EXTIENDE` el ensamblador** (`engine-input.assembler.ts`, el núcleo del change): `resolveTargetSnapshot` y `resolvePeerSnapshot` en modo `asOf` resuelven el snapshot (precio + marketCap si existe) desde el agregado persistido `historical-price` a la fecha `asOf`. Regla point-in-time: la fila con `priceDate` MÁS RECIENTE `≤ asOfDate` (día hábil inmediatamente anterior o igual, MISMA disciplina que el `resolveFxRate` de la Fase 2b).
- **RELAJA la regla D2 de Fase 3** (asOf exige `marketSnapshot` del llamante): el precio histórico de base de datos es point-in-time correcto (nunca el de hoy), así que el `marketSnapshot` del llamante pasa a ser un OVERRIDE OPCIONAL. Se elimina el lanzamiento duro de `MissingMarketSnapshotError` cuando hay precio histórico resoluble.
- **Degradación honesta (FR-18)**: un ticker/fecha sin precio histórico → se anota (`peersWithoutSnapshot`, como hoy) SIN fabricar un precio; nunca se inventa una cifra plausible. Reemplaza el `{ price: 0 }` cableado por una resolución real cuando la hay, y por una anotación honesta cuando no.
- **Persistencia idempotente por la fecha RESUELTA que devuelve la fuente**, no por la fecha pedida (la lección CRÍTICA de la Fase 2b): la serie se persiste deduplicada por `(companyId, priceDate)`.
- **Egress nuevo a FMP** de precios históricos (endpoint `historical-price-eod` de `/stable`) y de market cap histórico (endpoint `historical-market-capitalization` de `/stable`).

**Fuera de alcance**: el runner de walk-forward, el scoring del backtest y el informe de monotonicidad (Fase 3b-ii, change separado); healthchecks runtime de la fuente (FR-36, sigue diferido); cualquier UI; el flujo de estudio en vivo (ingesta/compute sin `asOfDate`), que NO se toca; el bump de `ENGINE_VERSION` (este change no cambia la fórmula del motor — ver design D9).

## Capabilities

### New Capabilities

- `gap-finder-historical-price`: el sourcing point-in-time de precios históricos (fuente FMP `QUOTES`, el agregado `historical-price` con persistencia idempotente por la fecha resuelta) y la resolución del snapshot de mercado a la fecha `asOf` en el ensamblador (día hábil ≤ fecha), con degradación honesta cuando no hay precio.

### Modified Capabilities

- `gap-finder-source-ports`: se añade el contrato `HistoricalPriceProvider` (con token `GAP_FINDER_HISTORICAL_PRICE_PROVIDER`, capacidad `CAPABILITY.QUOTES`) y el modelo canónico `CanonicalHistoricalPrice` a los puertos intra-BC.
- `gap-finder-fmp-adapter`: el adaptador FMP implementa además `HistoricalPriceProvider` (serie de precios EOD + market cap histórico de la API `/stable`), sumando la capacidad `QUOTES` a su lista.
- `gap-finder-engine-assembly`: el ensamblador resuelve el snapshot de mercado en modo `asOf` desde el agregado `historical-price` point-in-time; la exigencia de `marketSnapshot` del llamante se RELAJA a override opcional; los peers dejan de degradar a `{ price: 0 }` cableado.

## Business rules affected

- **BR-GAPFINDER-004** (`gap-finder/study`, snapshot inmutable) — `mantiene`: este change no toca la escritura de estudios ni su inmutabilidad; solo mejora cómo se resuelve el snapshot de entrada en modo `asOf`.
- **BR-GAPFINDER-010** (`gap-finder/study`, determinismo + `engineVersion`) — `mantiene`: el motor puro (`engine/domain/`) NO cambia; esto es fontanería de ensamblado/I-O, no un cambio de fórmula. NO exige bump de `ENGINE_VERSION` ni regeneración de golden (contraste explícito con la Fase 2b, que SÍ bumpeó porque cambió la aritmética de cuota — ver design D9).
- **BR-GAPFINDER-013** (`gap-finder/market-share`, FX point-in-time al cierre fiscal) — `mantiene`: la resolución del snapshot histórico aplica la MISMA disciplina point-in-time (`priceDate ≤ asOfDate`, nunca el presente) que la regla FX (`rateDate ≤ fecha`); son reglas hermanas, no se contradicen.

### Nuevas

- BR-GAPFINDER-014 en `gap-finder/historical-price` — En modo `asOfDate` el snapshot de mercado (precio y, si existe, market cap) se resuelve point-in-time desde el precio histórico persistido: la fila con `priceDate` MÁS RECIENTE `≤ asOfDate` (día hábil inmediatamente anterior o igual), NUNCA el precio de hoy y NUNCA un precio fabricado; el llamante PUEDE aportar un `marketSnapshot` que actúa como override opcional; sin precio histórico resoluble y sin override, el ticker/fecha se anota y degrada honestamente, sin inventar cifra (relaciona con la honestidad FR-18 y con BR-GAPFINDER-013, la misma disciplina point-in-time aplicada al FX).

## Harness rules applicable

- **HR-FLOWS-001** (blocking) — COMPLY: la ingesta ya es composite handler + controller fino; el sourcing de precios históricos se añade dentro del flujo existente, sin duplicar dispatch.
- **HR-CODEGEN-001** (blocking) — COMPLY: los providers del adaptador de precios se registran en el `gap-finder.module.ts` generado por barrel-and-spread (bloque MANUALLY MAINTAINED, patrón del BC); `historical-price` se genera con `catalyst generate`.
- **HR-MODULES-001** (blocking) — COMPLY: sin shadow modules; el adaptador de precios vive dentro del BC gap-finder como los de FMP/FRED.
- **HR-ACL-001** (blocking) — COMPLY: `CanonicalHistoricalPrice` es modelo de dominio propio; sin double casts sobre la wire shape de FMP.
- **HR-BRIDGES-001 / HR-PORTS-001** (blocking) — COMPLY: el puerto `HistoricalPriceProvider` vive en `@app/gap-finder/sources/infrastructure/ports/` (intra-BC, no en `@bridges`) porque no hay consumidor cross-BC — mismo criterio que los puertos de fuentes de 2a/2b.
- **HR-MODES-001** (informational) — COMPLY: Solution mode; solo se añade la fuente y la resolución que el agujero del backtesting exige.

## Impact

- **Nuevo código** (hand-written, TDD): puerto `HistoricalPriceProvider` + token, `CanonicalHistoricalPrice`, adaptador FMP de precios históricos (`fmp-historical-price` — cliente reusa `FmpHttpClient`, mapper puro + wire types), la resolución point-in-time del snapshot en el ensamblador, la persistencia idempotente de la serie en la ingesta.
- **Codegen** (`catalyst generate`): nuevo agregado `historical-price` (CRUD completo); permisos `gapFinder.historicalPrice.*` en el seed (auto-añadidos por `catalyst generate`; verificar).
- **Editado**: `source-adapter.port.ts` (nada — `QUOTES` ya está), FMP adapter/providers (+`HistoricalPriceProvider`), `ingestion.service.ts` (resolver + persistir la serie histórica), `engine-input.assembler.ts` (resuelve snapshot desde `historical-price`, relaja D2), `engine.errors.ts` (`MissingMarketSnapshotError` deja de lanzarse cuando hay precio — se conserva para el caso sin cobertura del target), `gap-finder.module.ts` (registro del adaptador de precios), `blueprint/gap-finder/CONTEXT.md` (estado Fase 3b-i).
- **Base de datos**: tabla nueva `gap_finder_historical_price`. Backfill: ingesta de la serie histórica de AAPL + peers para una ventana pasada, de modo que un compute `asOf` real pueda pricear los peers.
- **Dependencias**: ninguna nueva de runtime (FMP se consume por el `FmpHttpClient` ya presente).
- **Seguridad**: nuevo egress saliente a la API de FMP de precios/market-cap históricos → el gate `/security-review` aplica sobre esa superficie (egress nuevo; sin secreto nuevo — reusa `FMP_API_KEY`). Sin endpoints públicos nuevos.
