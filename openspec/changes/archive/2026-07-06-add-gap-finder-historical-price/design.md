# Design: add-gap-finder-historical-price

## Context

El ensamblador (`engine/application/engine-input.assembler.ts`) es la ÚNICA pieza del flujo del motor con I/O; el núcleo (`engine/domain/`) es puro y determinista (pinned por `domain-purity.spec.ts`). En modo `asOfDate` (point-in-time, FR-31 / ADR-013) el ensamblador ya filtra financieros por `filingDate ≤ asOfDate`, vintages por `estimateDate ≤ asOfDate`, y resuelve el FX al cierre fiscal (Fase 2b, `resolveFxRate`: fila con `rateDate ≤ fecha` más reciente). Pero el **snapshot de mercado** (precio, marketCap) en modo `asOf` está sin resolver:

```ts
// resolveTargetSnapshot — Fase 3, hoy
if (asOfDate) {
  return callerSnapshot as MarketSnapshot;   // D2: el llamante DEBE traerlo
}
// resolvePeerSnapshot — Fase 3, hoy
if (asOfDate) {
  degradation.peersWithoutSnapshot.push(peerTicker);
  return { price: 0 };                        // TODOS los peers a precio cero
}
```

Y el guard duro al entrar:

```ts
if (asOfDate && !request.marketSnapshot) {
  throw new MissingMarketSnapshotError(asOfDate);   // D2 de Fase 3
}
```

La razón histórica de D2: sin feed de precios históricos, la única forma de no contaminar un cálculo contrafactual con el precio de HOY era o bien exigir el snapshot al llamante (target) o degradar a cero (peers). El resultado documentado (CONTEXT.md): un compute `asOf` real siempre sale `NOT_RATED` porque ningún peer tiene precio. Es la limitación que esta fase levanta.

La capacidad `CAPABILITY.QUOTES` YA está declarada en `source-adapter.port.ts` (catálogo completo por forward-compat) pero ningún adaptador la implementa. FMP publica precios EOD históricos y market cap histórico en su API `/stable` (misma base y patrón `?symbol=` que el adaptador FMP actual). Es la fuente natural, y reusa el `FmpHttpClient` ya probado.

La restricción es idéntica a la del FX: el snapshot correcto para una fecha `asOf` es el del **día hábil inmediatamente anterior o igual** a esa fecha, jamás uno posterior. Misma disciplina point-in-time que `filingDate ≤ asOfDate` y que `resolveFxRate`.

## Goals / Non-Goals

### Goals

- Incorporar una fuente de precios históricos (FMP `QUOTES`) clonando el patrón de resiliencia de FMP/FRED.
- Persistir la serie histórica en un agregado `historical-price` idempotente por `(companyId, priceDate)`, keyeando por la fecha RESUELTA que devuelve la fuente (lección crítica de 2b).
- Resolver el snapshot de mercado (`price` + `marketCap`) en modo `asOf` desde ese agregado, point-in-time (`priceDate ≤ asOfDate` más reciente).
- Relajar la regla D2 de Fase 3: el `marketSnapshot` del llamante pasa a ser un override opcional; el precio histórico es point-in-time correcto por construcción.
- Degradación honesta (FR-18): sin precio histórico → se anota, nunca se fabrica.
- Mantener el motor puro y SIN bump de `ENGINE_VERSION` (esto es I/O de ensamblado, no fórmula).

### Non-Goals

- **El runner de walk-forward, el scoring del backtest y el informe de monotonicidad** → Fase 3b-ii (change separado). Esta fase entrega la fuente + la resolución del snapshot, nada más.
- **Healthchecks runtime** de la fuente (FR-36) — sigue diferido como en FMP/FRED.
- **El flujo en vivo** (ingesta/compute sin `asOfDate`): NO se toca. El snapshot live sigue viniendo del `ProfileProvider`.
- **UI / widgets** de ningún tipo.
- **Bump de `ENGINE_VERSION`**: el motor puro no cambia (ver D9).

## Decisions

### D1 — Sourcing (I/O) vs lectura point-in-time (ensamblador), simetría con el FX

El principio rector, calcado de la separación FX de 2b:

```
  ┌─────────── SOURCING (I/O) ───────────┐        ┌── LECTURA point-in-time (ensamblador) ──┐
  │                                        │        │                                          │
  FMP /stable ──▶ FmpHistoricalPriceAdapter ──▶ ingesta ──▶ historical_price (BD)              │
  (HistoricalPriceProvider.getPriceSeries)   │                       │                          │
                                              ▼                       ▼                          │
                              (persistencia idempotente         EngineInputAssembler:           │
                               por companyId+priceDate,          resolveTargetSnapshot /         │
                               fecha RESUELTA)                    resolvePeerSnapshot en modo    │
                                                                  asOf → fila priceDate ≤ asOf   │
                                                                  más reciente                    │
```

- **Sourcing** (bajar la serie, guardarla) es I/O → vive en `sources/` (adaptador FMP de precios) e `ingestion/` (persistencia).
- **Lectura point-in-time** (buscar la fila por fecha) es una consulta de base de datos DENTRO del ensamblador — NO llama al puerto, exactamente como `resolveFxRate` lee filas `fx-rate` vía `getFxRatesHandler`. El puerto lo consume la ingesta, no el ensamblador. Esto mantiene el ensamblador sin dependencia de red y el modo `asOf` reproducible.

### D2 (RESUELVE EL "getPriceAt vs getPriceSeries") — El puerto expone `getPriceSeries(ticker, from, to)`

El contrato del puerto es una descarga de RANGO, no un punto:

```ts
export interface HistoricalPriceProvider extends SourceAdapter {
  getPriceSeries(ticker: string, from: string, to: string): Promise<CanonicalHistoricalPrice[]>;
}
export const GAP_FINDER_HISTORICAL_PRICE_PROVIDER = Symbol('GAP_FINDER_HISTORICAL_PRICE_PROVIDER');
```

**Por qué serie y no punto**: el backtesting hará walk-forward sobre MUCHAS fechas `asOf` de un mismo ticker; pedir precio-a-precio (`getPriceAt`) dispararía N llamadas a FMP por ticker. Bajar la serie de una ventana una sola vez y persistirla deja resueltas TODAS las fechas de esa ventana con una llamada por ticker (más las de market cap). El punto-en-el-tiempo lo hace el ensamblador leyendo la fila `priceDate ≤ asOf` más reciente de la BD — no el puerto. Es más eficiente para el backfill y mantiene el patrón "el puerto es sourcing, el ensamblador es lectura" idéntico al FX. `getPriceAt` como conveniencia queda descartado: sería una segunda puerta al mismo dato y tentaría a saltarse la persistencia.

### D3 — Forma del agregado `historical-price`

Campos de dominio (además de los obligatorios `id`/`rowId`/timestamps de Aurora):

| Campo | Tipo | Razón |
| --- | --- | --- |
| `companyId` | `id` (FK → `GapFinderCompany`) | Identidad POR EMPRESA, consistente con `annual-financial` (que keyea por `companyId`, no por ticker): el ticker puede cambiar (`ticker-history`), la empresa no. |
| `priceDate` | `date` | Día hábil al que corresponde el cierre. Clave del lookup point-in-time (`priceDate ≤ asOf` más reciente). |
| `close` | `decimal[12,4]` | Precio de cierre, familia PRECIO (misma escala que `study.price`, `[12,4]`) — es un precio por acción, no una magnitud absoluta. |
| `marketCap` | `decimal[18,2]` nullable | Capitalización a esa fecha; familia MAGNITUD (como `revenue`, `[18,2]`). Nullable: alimenta EV/múltiplos cuando existe; su ausencia degrada esas cifras a esa fecha (D7). |
| `source` | `varchar(64)` nullable | Código de la fuente (`fmp`), informativo — NO FK, mismo criterio que `annual-financial.source`/`fx-rate.source`. |
| `ingestedAt` | `dateTime` | Cuándo lo ingirió gap-finder (auditoría de frescura, igual que `annual-financial`/`fx-rate`). |

**Índice único compuesto** `(companyId, priceDate)`: una sola fila por empresa y día. Es la clave natural que hace la persistencia idempotente (D8) y la que sirve el lookup (`WHERE companyId = .. AND priceDate <= asOf ORDER BY priceDate DESC LIMIT 1`). Se declara con `indexFields` sobre `priceDate` (patrón de `annual-financial`/`fx-rate`), con `indexName` explícito `gf_historical_price_company_date` (≤ 63 chars). `hasOAuth: true` / `hasAuditing: true` como el resto del BC; `displayField: priceDate`; `excludedOperations` como los demás agregados.

### D4 — Regla point-in-time: precio al día hábil ≤ `asOfDate`

El snapshot para una fecha `asOf` se busca por `priceDate`. La regla, calcada de `resolveFxRate`:

> El snapshot aplicable a una fecha `asOf` es el de la fila `historical_price` con `priceDate ≤ asOf` MÁS RECIENTE (para ese `companyId`). Nunca una fecha posterior a `asOf`.

Un `asOf` en sábado usa el cierre del viernes, no el del lunes. Es la misma disciplina que `filingDate ≤ asOfDate` y que el FX (`rateDate ≤ fecha`): jamás contaminar un cálculo contrafactual con información del futuro. En modo live (`asOfDate` ausente) el snapshot sigue viniendo del `ProfileProvider` — esta regla NO aplica al camino live.

### D5 (RELAJA D2 de Fase 3) — El `marketSnapshot` del llamante pasa a override OPCIONAL

Un precio de la tabla `historical-price` es point-in-time correcto por construcción (nunca es el precio de hoy: es el cierre de la fecha pedida o el anterior). Por tanto la razón de D2 de Fase 3 (obligar el snapshot para no filtrar el presente) desaparece. La nueva jerarquía de resolución en modo `asOf`:

- **Target**: `callerSnapshot` (override opcional, si se aporta) → precio histórico (`priceDate ≤ asOf`) → si no hay ninguno, no es priceable y degrada (el `revenueSharePct`/valoración de ese estudio queda `null`/`NOT_RATED`, como el degrade ya existente cuando no hay datos). El override sigue siendo útil para "¿y si el precio hubiera sido X?" o para fechas fuera de la ventana ingerida.
- **Peers**: precio histórico (`priceDate ≤ asOf`) → si no hay, se anota en `peersWithoutSnapshot` (como hoy) SIN precio fabricado.

Se ELIMINA el lanzamiento duro de `MissingMarketSnapshotError` cuando hay precio histórico resoluble. Se CONSERVA la clase de error para el caso en que ni hay precio histórico ni override para el target (mensaje ajustado): un estudio sin ninguna forma de pricear el target no puede calcularse, y eso debe decirse en voz alta, no fabricarse.

### D6 — Degradación honesta ante ausencia de precio (FR-18)

`MarketSnapshot.price` es `number` (requerido) en el modelo del motor, y el motor NO se toca (D9). Un peer sin fila `historical-price` para su `asOf` se anota en `degradation.peersWithoutSnapshot` EXACTAMENTE como hoy — la anotación ES la señal honesta. La diferencia con Fase 3 es que hoy TODOS los peers caen ahí (no hay feed); tras este change, solo los que de verdad carecen de precio a esa fecha. No se fabrica un precio no-cero plausible: la ausencia se declara, no se maquilla. El `marketCap` nullable se propaga como `undefined` cuando la fila no lo trae, degradando solo las cifras EV a esa fecha (no el precio).

> Nota de implementación (no reabre decisión): se preserva el sentinel actual de "peer sin snapshot" (hoy `{ price: 0 }` + anotación) para no tocar el contrato `MarketSnapshot` del núcleo. El motor ya excluye de las comparativas de precio a un peer anotado sin snapshot; lo que cambia es que ahora la mayoría SÍ tendrá snapshot real. Si una fase futura quisiera un `price?` opcional en `MarketSnapshot`, sería un cambio del núcleo (con bump de versión) y NO pertenece aquí.

### D7 (RESUELVE EL OPEN de marketCap) — FMP expone market cap histórico en `/stable`

El endpoint `historical-price-eod` de la API `/stable` devuelve OHLC + volumen + VWAP, pero NO market cap. La pregunta abierta del brief era si eso obligaría a degradar las cifras EV en modo `asOf`. **Verificado**: la API `/stable` de FMP expone un endpoint DEDICADO de market cap histórico (`historical-market-capitalization`, `?symbol=`, devuelve `{ symbol, date, marketCap }`, hasta 30 años). El agujero NO existe.

**Opciones evaluadas**:

1. **Endpoint dedicado `historical-market-capitalization`** (recomendada). El adaptador hace DOS descargas por ticker (precio EOD + market cap histórico), ambas keyeadas por `date`, y el mapper las alinea por fecha en un solo `CanonicalHistoricalPrice` por día. Coste: una segunda llamada FMP por ticker en el backfill (barato — es una descarga de rango de una vez, D2).
2. **Reconstruir `marketCap = close × sharesOutstanding`**. `annual-financial` YA lleva `sharesOutstanding` (verificado). Pero es granularidad ANUAL: usar las acciones del cierre fiscal para pricear un día cualquiera introduce error (recompras, emisiones intra-año). Queda como FALLBACK cuando la Opción 1 no cubra una fecha (empresa sin serie de market cap en FMP): reconstruir con las `sharesOutstanding` del ejercicio vigente a esa fecha, anotándolo. Nunca fabrica el precio (`close` es real); solo aproxima `marketCap`, y solo si se decide activarlo.

**Recomendación**: Opción 1 como fuente primaria de `marketCap`; la Opción 2 documentada como fallback opcional pero NO obligatoria para esta fase (si FMP no cubre un market cap, `marketCap` queda `null` y las cifras EV de ese punto degradan honestamente — FR-18). NO es un spike bloqueante: el endpoint existe y el aggregate ya tiene `marketCap` nullable, así que la forma no cambia gane quien gane.

### D8 — Persistencia idempotente por la fecha RESUELTA (lección crítica de 2b)

La ingesta persiste la serie idempotentemente por `(companyId, priceDate)`, keyeando por la `priceDate` que DEVUELVE la fuente (la fecha real de cada observación EOD), NO por un rango o una fecha pedida. Re-ingerir la misma ventana no duplica filas. Es exactamente la lección de la Fase 2b (`resolveGroupFxRates` deduplica por el `rateDate` RESUELTO, no por `fiscalPeriodEnd`): un festivo o fin de semana no genera una fila fantasma, porque la clave es el día hábil real que trae el proveedor.

### D9 (CONTRASTE EXPLÍCITO con 2b) — NO se bumpea `ENGINE_VERSION`

La Fase 2b SÍ bumpeó `ENGINE_VERSION` (1.0.0 → 1.1.0) porque cambió la ARITMÉTICA de la cuota de mercado (`revenue · fxRate`) dentro de `engine/domain/calculators/market-share.ts` — una fórmula del núcleo. Este change es distinto: **NO toca `engine/domain/`**. El motor sigue recibiendo un `EngineInput` ya ensamblado con la misma forma; lo único que cambia es DE DÓNDE saca el ensamblador el `marketSnapshot` en modo `asOf` (de la BD en vez de exigirlo/cerarlo). Es I/O de ensamblado, no metodología de scoring. Por tanto:

- **NO se bumpea `ENGINE_VERSION`** (sigue `1.1.0`).
- **Las golden fixtures de `EngineInput` NO cambian** (siguen congelando su propio snapshot; no dependen de la fuente).
- BR-GAPFINDER-010 se respeta: no hay cambio de fórmula/parámetro que exija versión nueva.

Esto se afirma explícitamente porque es la clase de cambio que un revisor podría confundir con un cambio de motor. No lo es.

### D10 — Solo cambia el camino `asOf`; el live es intocable

El único código que cambia en el ensamblador es el brazo `if (asOfDate)` de `resolveTargetSnapshot`/`resolvePeerSnapshot` y el guard de entrada (D5). El brazo live (`ProfileProvider.getProfile`) queda idéntico. La ingesta en vivo de fundamentales/estimaciones/peers/FX no cambia; se AÑADE un paso de ingesta de serie histórica (que puede correr en el mismo flujo o como backfill dirigido). Riesgo de regresión sobre el flujo live probado de 2a/3: nulo por construcción.

## Risks / Trade-offs

- **Ventana de backfill acotada**: solo las fechas dentro de la ventana histórica ingerida tienen precio. Un `asOf` fuera de esa ventana degrada (o usa el override del llamante). Mitigación: el backfill se dimensiona a la ventana de backtesting que Fase 3b-ii vaya a usar; fuera de eso, la degradación es honesta.
- **`priceDate` como `timestamptz` bajo el capó**: el CLI mapea `date → timestamptz` (mismo gotcha ya documentado en `filingDate`/`fiscalPeriodEnd`). El escritor debe normalizar a medianoche UTC para que las comparaciones `priceDate ≤ asOf` sean correctas, igual que se hace con el FX.
- **Doble descarga FMP por ticker** (precio + market cap): dobla las llamadas del backfill de precios. Aceptado: es una descarga de rango de una vez por ticker (D2), no por fecha; y `marketCap` es nullable, así que la de market cap puede fallar/omitirse sin romper el precio.
- **`marketCap` nullable degrada EV en modo asOf**: si FMP no cubre el market cap de una empresa/fecha, las cifras EV de ese punto degradan (no el precio). Es el comportamiento honesto (FR-18), no un fallo; la Opción 2 de D7 queda como escape opcional futuro.
- **Confusión con un cambio de motor**: un revisor podría exigir bump de `ENGINE_VERSION`. D9 lo desactiva explícitamente: `engine/domain/` no se toca, las golden no cambian. El gate `judgment-day` debe verificar precisamente esto (pureza del núcleo intacta, sin bump).
- **Egress nuevo a FMP**: amplía la superficie de red saliente (dos endpoints `/stable` nuevos). Mitigación: reusa `FmpHttpClient` (backoff, timeout, errores tipados, inerte sin `FMP_API_KEY`); el gate `/security-review` cubre el egress nuevo. Sin secreto nuevo.
