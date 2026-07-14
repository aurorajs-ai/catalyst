---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/decision-review
paths:
  - cliter/gap-finder/decision-review.aurora.yaml
  - backend/src/@app/gap-finder/shared/services/gap-finder-shadow-review.service.ts
last_updated: 2026-07-14
keywords:
  - seguimiento sombra
  - shadow tracking
  - post-mortem
  - horizonte de revisión
  - review horizon
  - retorno del activo
  - asset return
  - coste de omisión
  - omission cost
---

# Reglas de GapFinderDecisionReview

> **Glosario**:
>
> - **Decision review**: medición sombra de una decisión a un horizonte fijo (6/12/24 meses) — qué hizo el activo desde `priceAtDecision`, se ejecutara o no la operación. Es el insumo del post-mortem (V6) y del coste de omisión.

---

## BR-GAPFINDER-025 — Honestidad e idempotencia del seguimiento sombra: una fila `decision-review` se computa SOLO cuando un horizonte (6/12/24m) ha madurado dentro de la ventana de tolerancia, con el retorno REAL del activo desde `priceAtDecision` hasta el precio live en la medición; benchmarks y alfa quedan NULL (sin-dato) mientras no exista fuente TR; un horizonte no alcanzado o un precio que la fuente no puede dar produce NINGUNA fila (nunca un retorno fabricado); el índice único `(decisionId, horizonMonths)` hace la escritura once/idempotente (serie append-only, D6 del schema).

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-14-add-gap-finder-postmortem-review/proposal.md`                |

### Enunciado

Una fila `decision-review` para `(decisionId, horizonMonths)` solo se escribe cuando ese horizonte acaba de madurar dentro de la ventana de tolerancia de 14 días (`computeHorizonMaturity` → `IN_WINDOW`); fuera de esa ventana —futuro (`NOT_YET_REACHED`) o vencimiento perdido (`MISSED`)— no se escribe nada, porque el precio live de hoy mediría un horizonte distinto al declarado (fabricación). El retorno persistido es siempre el REAL desde `priceAtDecision` hasta el precio live del momento de la medición (`computeAssetReturnPct`, con guarda de división por cero y normalización de `numeric`-string de Drizzle), redondeado a la escala del schema (`decimal[8,4]`) antes de persistir; benchmarks, alfa y `rangeReached` se persisten siempre `NULL` (no existe fuente Total-Return). El índice único `(decisionId, horizonMonths)` (`decision-review.aurora.yaml`) hace la escritura once/idempotente sobre una serie append-only (`update`/`updateAndIncrement`/`upsert` excluidos del CRUD generado).

### Casos exhaustivos

| #   | Estado de maduración / contexto | ¿Existe ya fila para ese par? | ¿Precio de fuente disponible? | Resultado |
| --- | ------------------------------- | ----------------------------- | ----------------------------- | --------- |
| 1   | `NOT_YET_REACHED` (`hoy < vencimiento`) | — | — | ninguna fila (futuro; `skippedNotMatured`) |
| 2   | `IN_WINDOW` exactamente en la fecha de vencimiento | no | sí | fila escrita con `assetReturnPct` real |
| 3   | `IN_WINDOW` en el borde de tolerancia (`vencimiento + 14 días`) | no | sí | fila escrita (última oportunidad antes de `MISSED`) |
| 4   | `MISSED` (`vencimiento + 15 días` o más) | no | — | ninguna fila, sin-dato **permanente** (`skippedNotMatured`) |
| 5   | `IN_WINDOW` pero ya existe fila para `(decisionId, horizonMonths)` | sí | — | ninguna escritura, idempotencia (`skippedAlreadyPresent`) — no importa si el precio cambió |
| 6   | `getProfile(ticker)` lanza (`SourceDownError`/`SourceRateLimitedError`/`SourceNotFoundError`) | — | no | ninguna fila para NINGUNA decisión de ese ticker/horizonte (`skippedTickers`); warn log; el resto de tickers continúa |
| 7   | `getProfile(ticker)` resuelve pero `profile.price` es `null`/`undefined` | — | no (tratado igual que error) | ninguna fila para ese ticker; `skippedTickers` |
| 8   | `IN_WINDOW` + precio de fuente válido, pero `priceAtDecision === 0` (o no finito) | no | sí | **SÍ se escribe la fila** (cobertura/idempotencia no se ven afectadas), pero `assetReturnPct` persiste `NULL` — guarda de división, nunca `Infinity` ni un 0 fabricado |
| 9   | Cualquiera de los casos 2/3/8 | — | — | `sectorReturnPct`/`marketReturnPct`/`alphaVsSectorPct`/`alphaVsMarketPct`/`rangeReached` **siempre** `NULL` en la fila escrita (D3 — sin fuente TR) |

### Implementa

- `backend/src/@app/gap-finder/judgment/domain/evaluators/horizon-maturity.ts:10` — `SHADOW_REVIEW_TOLERANCE_DAYS = 14`, la constante que fija la ventana
- `backend/src/@app/gap-finder/judgment/domain/evaluators/horizon-maturity.ts:51-70` — `computeHorizonMaturity`: clasifica `today` en `NOT_YET_REACHED`/`IN_WINDOW`/`MISSED` contra `[vencimiento, vencimiento+14d]`
- `backend/src/@app/gap-finder/judgment/domain/evaluators/asset-return.ts:11-23` — `computeAssetReturnPct`: normaliza con `toFiniteNumber`, guarda `priceAtDecision === 0` (evita `Infinity`), redondea con `roundToScale(...,4)`
- `backend/src/@app/gap-finder/shared/services/gap-finder-shadow-review.service.ts:100-116` — idempotencia por `existingHorizons` (Set por decisión) + filtro de maduración (`status !== IN_WINDOW` → `skippedNotMatured`)
- `backend/src/@app/gap-finder/shared/services/gap-finder-shadow-review.service.ts:78-94` — un `getProfile` por ticker distinto; `quote === null` (error o precio ausente) → `skippedTickers`, sin escrituras para ese ticker, el resto continúa
- `backend/src/@app/gap-finder/shared/services/gap-finder-shadow-review.service.ts:118-134` — escritura de la fila: `assetReturnPct` calculado, `sectorReturnPct`/`marketReturnPct`/`alphaVsSectorPct`/`alphaVsMarketPct`/`rangeReached` siempre `null`, `computedAt: today.toISOString()`
- `cliter/gap-finder/decision-review.aurora.yaml:48-58` — índice único compuesto `(decisionId, horizonMonths)`, clave natural que rechaza una segunda review
- `cliter/gap-finder/decision-review.aurora.yaml:124-133` — `excludedOperations` (`update`, `updateAndIncrement`, `upsert`) — serie append-only (D6)

### Tests

- `backend/src/@app/gap-finder/judgment/domain/evaluators/horizon-maturity.spec.ts` › `asserts the tolerance window constant driving the boundary is 14 days`, `is NOT_YET_REACHED the day before the horizon matures`, `is IN_WINDOW exactly on the maturity date`, `is IN_WINDOW at the tolerance boundary (maturity + 14 days)`, `is MISSED one day past the tolerance boundary (maturity + 15 days)`, `is MISSED permanently for a horizon far in the past (pre-cron decision)`
- `backend/src/@app/gap-finder/judgment/domain/evaluators/asset-return.spec.ts` › `computes a positive return, rounded to scale 4`, `rounds a non-terminating division to 4 decimals instead of throwing`, `normalizes Drizzle numeric-strings on both sides`, `degrades to null (never a fabricated 0) when priceAtDecision is an empty string`, `degrades to null when priceAtDecision is zero (division guard, not Infinity)`
- `backend/src/@app/gap-finder/shared/services/gap-finder-shadow-review.service.spec.ts` › `writes a review for a horizon that just matured (createdAt + 6m == today)`, `skips a horizon that has not matured yet (no write, no fabrication)`, `skips a MISSED horizon (matured long before this cron existed) — permanent sin-dato`, `is idempotent: does not recompute a horizon that already has a decision-review row`, `makes ONE getProfile call per distinct ticker, even across multiple decisions`, `benchmarks/alpha/rangeReached are ALWAYS null — no TR-index source exists (design D3)`, `skips a ticker honestly on a source error — no writes for that ticker, run continues for others`
- `backend/test/acceptance/gap-finder/post-mortem.e2e-spec.ts` › `benchmarks/alpha are always null in the response (@rule BR-GAPFINDER-025 honesty)`

### Reglas relacionadas

- **BR-GAPFINDER-001** — `priceAtDecision` es el ancla que esta regla consume (no la modifica); vive en [`decision.md`](./decision.md).
- **BR-GAPFINDER-024** — mismo principio de honestidad: los campos de benchmark/alfa de `position` también quedan `NULL` hasta que exista fuente TR; vive en [`position.md`](./position.md).
- **BR-GAPFINDER-026** — la cobertura universal (qué decisiones entran en el cómputo) es complementaria a esta regla (que define CUÁNDO se escribe); ambas viven en este mismo archivo.

---

## BR-GAPFINDER-026 — Cobertura universal del seguimiento sombra: TODA decisión (DISCARD, WAIT, ENTER; posición abierta o cerrada) entra en seguimiento sombra desde `priceAtDecision` (FR-24); el coste de omisión de los descartes se mide sobre retornos reales de decisión y el retorno post-venta compara el resultado realizado contra el retorno sombra al horizonte.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-14-add-gap-finder-postmortem-review/proposal.md`                |

### Enunciado

El cron sombra itera TODAS las decisiones activas (`deletedAt IS NULL`) sin filtrar por `outcome` ni por estado de posición: un `DISCARD`, un `WAIT` o un `ENTER` (con posición abierta o cerrada) reciben exactamente el mismo tratamiento de escritura porque todos tienen `priceAtDecision` NOT NULL (BR-GAPFINDER-001). La segmentación por outcome, categoría de descarte o veredicto del estudio ocurre en la QUERY de analítica (`gapFinderPostMortem`/`PostMortemHandler`), no en el cron: el coste de omisión agrupa los `DISCARD` por `discardCategory` sobre su `assetReturnPct` a 12 meses, y el retorno post-venta compara el `realizedPnlPct` de una posición `CLOSED` contra la primera review madurada DESPUÉS de `closedAt` (qué habría pasado si se hubiera mantenido).

### Casos exhaustivos

| #   | Outcome / contexto de la decisión | ¿Cron escribe review (cobertura)? | ¿Qué agregador de D5 la consume? | Resultado |
| --- | --------------------------------- | --------------------------------- | -------------------------------- | --------- |
| 1   | `DISCARD`, cualquier `discardCategory` | sí (D2, sin filtro) | `computeOmissionCostByCategory` (a 12m) | entra en el bucket de su categoría; media positiva = el descarte costó dinero |
| 2   | `WAIT` | sí (D2, sin filtro) | ninguno directamente — `computeWaitEfficacy` deriva del `status` del `watchlist-item`, no lee `decision-review` | la fila se persiste igualmente por cobertura, aunque el agregador D5 actual no la explote |
| 3   | `ENTER`, posición `OPEN` | sí ("qué habría pasado si se mantiene", independiente del estado de la posición) | `computeHitRateByVerdict` (si `study.verdict` existe y hay review 12m madurada) | cuenta como hit/no-hit a 12m |
| 4   | `ENTER`, posición `CLOSED` (antes o después de que madure el horizonte) | sí (D2 — "posición ya cerrada" está expresamente en alcance) | `computePostSaleReturn` (primera review con `computedAt > closedAt`) + `computeHitRateByVerdict` | compara `realizedPnlPct` capturado vs el retorno sombra posterior a la venta |
| 5   | `ENTER` sin `study.verdict` asociado (estudio no vinculado o sin veredicto) | sí (el cron no filtra por relación con `study`) | excluido de `computeHitRateByVerdict` (filtro `d.outcome === 'ENTER' && d.study?.verdict`) | la review existe (cobertura), pero no participa del cubo del baremo |
| 6   | `DISCARD` de una categoría sin ninguna review a 12m madurada todavía | pendiente (madurará en un run futuro) | `computeOmissionCostByCategory` siempre bucketiza las 6 categorías | esa categoría reporta `n: 0`, `meanReturnPct: null` (sin-dato, nunca 0 fabricado) — el bucket NUNCA desaparece |
| 7   | Posición `CLOSED` sin ninguna review madurada con `computedAt > closedAt` todavía | pendiente | `computePostSaleReturn` excluye la entrada | no incrementa `n`; `meanDeltaPct` se calcula solo sobre las entradas maduras |
| 8   | Decisión con `deletedAt` NO nulo (borrado lógico) | no — `GapFinderGetDecisionsHandler` solo trae decisiones activas (`deletedAt IS NULL`, diseño D2) | no aplica | fuera del alcance de "TODA decisión"; nunca recibe review |

### Asunciones a verificar

- **[ASUNCIÓN]**: el filtro `deletedAt IS NULL` sobre "todas las decisiones activas" (caso 8) lo aplica por defecto el query builder subyacente de `GapFinderGetDecisionsHandler` (convención de soft-delete de Aurora `core-back`), no una línea explícita en el handler generado. `design.md` (D2: "El cron itera **todas las decisiones activas** (`deletedAt IS NULL`)") lo afirma explícitamente y es consistente con el patrón del resto del BC.

### Implementa

- `backend/src/@app/gap-finder/shared/services/gap-finder-shadow-review.service.ts:62-138` — el bucle principal NO filtra por `outcome` ni por estado de posición: trata `DISCARD`/`WAIT`/`ENTER` (abierto o cerrado) de forma idéntica, escribiendo una fila por `(decisión, horizonte)` que corresponda
- `backend/src/@app/gap-finder/judgment/application/post-mortem.handler.ts:69-84` — composición de lectura: `decisions` (con `decisionReviews`+`study`), `watchlistItems` (todos), `closedPositions` (`status: CLOSED`, con `decision.decisionReviews`) — la segmentación por outcome vive aquí, no en el cron
- `backend/src/@app/gap-finder/judgment/application/post-mortem.handler.ts:86-93` — `omissionCostByCategory`: filtra `d.outcome === 'DISCARD'`, mapea `discardCategory` + `assetReturnPct12m`
- `backend/src/@app/gap-finder/judgment/application/post-mortem.handler.ts:95-102` — `hitRateByVerdict`: filtra `d.outcome === 'ENTER' && d.study?.verdict`
- `backend/src/@app/gap-finder/judgment/application/post-mortem.handler.ts:39-52` — `firstPostSaleAssetReturnPct`: primera `decision-review` con `computedAt` posterior a `closedAt` de la posición
- `backend/src/@app/gap-finder/judgment/application/post-mortem.handler.ts:116-124` — `postSaleReturn`: compone `realizedPnlPct` normalizado + retorno sombra post-venta por posición cerrada
- `backend/src/@app/gap-finder/judgment/domain/evaluators/omission-cost.ts:32-45` — `computeOmissionCostByCategory`: bucketiza SIEMPRE las 6 categorías de `discardCategory`, incluso sin datos
- `backend/src/@app/gap-finder/judgment/domain/evaluators/hit-rate-by-verdict.ts:31-42` — `computeHitRateByVerdict`: bucketiza SIEMPRE los 5 veredictos
- `backend/src/@app/gap-finder/judgment/domain/evaluators/post-sale-return.ts:21-37` — `computePostSaleReturn`: excluye entradas sin review post-venta madurada (sin-dato)
- `backend/src/@app/gap-finder/judgment/domain/evaluators/wait-efficacy.ts:27-41` — `computeWaitEfficacy`: deriva del `status` del `watchlist-item` (no de `decision-review`), documentando por qué `WAIT` recibe review de cobertura pero esta métrica no la usa

### Tests

- `backend/src/@app/gap-finder/shared/services/gap-finder-shadow-review.service.spec.ts` › `covers ALL outcomes universally: DISCARD/WAIT/ENTER decisions all get reviews (design D2)`
- `backend/src/@app/gap-finder/judgment/domain/evaluators/omission-cost.spec.ts` › `returns all 6 discardCategory buckets even when some have no matured review`, `computes the mean 12m return for a category with matured reviews`, `excludes discards whose 12m review has not matured yet (null return)`, `keeps categories independent (a MOAT discard never bleeds into DEBT)`
- `backend/src/@app/gap-finder/judgment/domain/evaluators/hit-rate-by-verdict.spec.ts` › `returns all 5 verdict buckets even with no data`, `computes the fraction of positive 12m returns as a percentage`, `a cube with no matured reviews stays "— sin dato" (n:0, rate null), never a fabricated 0%`
- `backend/src/@app/gap-finder/judgment/domain/evaluators/post-sale-return.spec.ts` › `returns n:0 and null mean when there are no matured post-sale reviews`, `computes the mean delta (what you would have made minus what you captured)`, `excludes positions without a matured post-sale review (sin-dato, not fabricated)`
- `backend/src/@app/gap-finder/judgment/domain/evaluators/wait-efficacy.spec.ts` › `counts ARCHIVED items as notReached — no transition history exists to honestly attribute them to a prior ALERTED state`
- `backend/test/acceptance/gap-finder/post-mortem.e2e-spec.ts` › `places the matured DISCARD review in the DEBT omission-cost bucket (@rule BR-GAPFINDER-026 universal coverage)`, `places the matured ENTER review under its study verdict cube (UNDERVALUED)`, `a verdict cube with no matured data reports rate: null, n: 0 (sin-dato, never fabricated)`

### Reglas relacionadas

- **BR-GAPFINDER-025** — define CUÁNDO se escribe cada fila (ventana de tolerancia, idempotencia); esta regla define QUÉ decisiones entran. Ambas viven en este mismo archivo.
- **BR-GAPFINDER-019** — el descarte de una **idea** de triaje (sin `priceAtDecision`) queda expresamente FUERA de esta cobertura; el coste de omisión se mide solo a nivel de `decision`; vive en [`investment-idea.md`](./investment-idea.md).
- **BR-GAPFINDER-023** — la eficacia de esperas se deriva del ciclo de vida del `watchlist-item` que esa regla fija (WAITING → ALERTED → CONVERTED | ARCHIVED), sin alterarlo; vive en [`watchlist-item.md`](./watchlist-item.md).

