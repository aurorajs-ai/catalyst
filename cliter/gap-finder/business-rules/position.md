---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/position
paths:
  - cliter/gap-finder/position.aurora.yaml
  - backend/src/@app/gap-finder/judgment/application/close-position.handler.ts
last_updated: 2026-07-13
keywords:
  - posición
  - position
  - cierre de posición
  - close position
  - P/L realizado
  - realized PnL
  - exit reason
---

# Reglas de GapFinderPosition

> **Glosario**:
>
> - **Posición**: tenencia abierta por una decisión ENTER; su estado agregado (OPEN/CLOSED) resume la serie append-only de eventos (ADR-011), nunca la sustituye.

---

## BR-GAPFINDER-024 — Cerrar una posición = evento EXIT append-only + status CLOSED + `realizedPnl`/`realizedPnlPct` calculados de entrada→salida y redondeados a la escala del schema; benchmarks y alpha permanecen NULL hasta el cron sombra (cambio 7).

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-gap-finder-decisions-watchlist/proposal.md`                |

### Enunciado

Cerrar una posición añade un evento `EXIT` append-only (nunca se actualiza/borra ninguno anterior) y transiciona la posición a `CLOSED` en **una única transacción**, con `realizedPnl`/`realizedPnlPct` calculados entrada→salida y redondeados a la escala del schema (`decimal[18,2]` y `decimal[8,4]` respectivamente) antes de persistir. Los campos de benchmark y alfa (`benchmarkSectorReturnPct`, `benchmarkMarketReturnPct`, `alphaVsSectorPct`, `alphaVsMarketPct`) quedan `NULL` en el cierre: se rellenan más adelante por el cron sombra (cambio 7, aún no implementado).

### Casos exhaustivos

| #   | Estado previo / entrada | Resultado |
| --- | ------------------------- | --------- |
| 1   | posición `OPEN` con evento `ENTRY` registrado | evento `EXIT` append-only + `status: CLOSED` + `realizedPnl`/`realizedPnlPct` calculados y redondeados; benchmarks/alfa `NULL` |
| 2   | posición ya `CLOSED` | 400 (`judgmentPositionNotOpen`); no se añade evento |
| 3   | posición `OPEN` sin evento `ENTRY` registrado | 400 (`judgmentPositionMissingEntryEvent`); no se añade evento |
| 4   | `exitReason: KILL_CRITERION` sin `exitKillCriterion` | 400 (`judgmentExitKillCriterionRequired`); no se añade evento |
| 5   | `exitReason: KILL_CRITERION` con `exitKillCriterion` | se persiste `exitKillCriterion` en la actualización |
| 6   | `exitReason` distinto de `KILL_CRITERION` | `exitKillCriterion` forzado a `NULL` aunque venga poblado en el input |
| 7   | `entryEvent.price`/`quantity` llegan como string (`numeric` de Postgres) | se normalizan con `Number(...)` antes de calcular y de re-persistir en el evento EXIT (evita que `@Sanitize` rechace un string en `quantity`) |
| 8   | cálculo produce más decimales que la escala del schema (p. ej. división no exacta) | `computeRealizedPnl`/`roundToScale` redondean ANTES de persistir — nunca llega un float sin redondear al `@ApplySchema` |

### Implementa

- `backend/src/@app/gap-finder/judgment/application/close-position.handler.ts:34-53` — gates de validación: `exitKillCriterion` requerido si `KILL_CRITERION`, posición debe estar `OPEN`, debe existir evento `ENTRY`
- `backend/src/@app/gap-finder/judgment/application/close-position.handler.ts:66-77` — normalización `Number(entryEvent.price)`/`Number(entryEvent.quantity)` (lectura de columnas `numeric` como string) antes de calcular
- `backend/src/@app/gap-finder/judgment/application/close-position.handler.ts:79-112` — transacción única: `createPositionEventHandler` (evento `EXIT`, nunca update/delete de eventos previos) + `updatePositionByIdHandler` (`status: CLOSED`, `closedAt`, `exitReason`, `exitKillCriterion` condicional, `realizedPnl`, `realizedPnlPct`); benchmarks/alfa no se tocan (permanecen `NULL`)
- `backend/src/@app/gap-finder/judgment/domain/evaluators/realized-pnl.ts:10-22` — `computeRealizedPnl`: fórmula entrada→salida, redondeo a `[18,2]`/`[8,4]` vía `roundToScale`
- `backend/src/@app/gap-finder/judgment/domain/evaluators/round-to-scale.ts:8-10` — `roundToScale`: redondeo por `toFixed` (evita drift de `Math.round(x * 10**n)`) antes de que el `FieldSchema` decimal valide dígitos de `toString()`
- `cliter/gap-finder/position.aurora.yaml:104-151` — declara la escala (`realizedPnl` decimal[18,2], `realizedPnlPct` decimal[8,4]) y que benchmarks/alfa son `nullable: true`, rellenados "al cierre" — en la práctica, por el cron sombra futuro, no por este handler

### Tests

- `backend/src/@app/gap-finder/judgment/application/close-position.handler.spec.ts` › `appends an EXIT event and updates the position to CLOSED with computed realized P/L`, `normalizes string numerics from the repository (Drizzle returns numeric as string) before computing and re-persisting`, `runs the append + update inside ONE transaction`, `sets exitKillCriterion ONLY when exitReason is KILL_CRITERION`, `leaves exitKillCriterion null for non-KILL_CRITERION exit reasons`, `rejects closing an already-CLOSED position — no event appended`, `rejects a position missing its ENTRY event — no event appended`, `rejects KILL_CRITERION exit without exitKillCriterion`
- `backend/test/acceptance/gap-finder/judgment.e2e-spec.ts` › `closes the OPEN position: appends the EXIT event and computes rounded realized P/L (design D6)`, `rejects closing an already-CLOSED position and appends NO new event (single-exit v1)`

### Reglas relacionadas

- **BR-GAPFINDER-002** — el evento EXIT que esta regla crea es, en sí mismo, la instancia concreta del principio append-only (ADR-011): nunca se actualiza ni se borra (vive en [`position-event.md`](./position-event.md)).
- **BR-GAPFINDER-021** — el cierre reutiliza el mismo patrón de transacción única que `RecordDecisionHandler`, aunque vive en un handler distinto (`ClosePositionHandler`; vive en [`decision.md`](./decision.md)).

