---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/watchlist-item
last_updated: 2026-07-13
keywords:
  - watchlist
  - vigilancia
  - surveillance
  - rango de interés
  - interest range
  - alerta
  - alerted
  - máquina de estados
  - state machine
paths:
  - cliter/gap-finder/watchlist-item.aurora.yaml
  - backend/src/@app/gap-finder/shared/services/gap-finder-surveillance.service.ts
---

# Reglas de GapFinderWatchlistItem

> **Glosario**:
>
> - **Watchlist item**: seguimiento activo de una decisión WAIT — el sistema vigila el ticker (rango de precio, kill criteria automáticos, earnings próximos) y avisa al analista; nunca opera por él.

---

## BR-GAPFINDER-023 — La vigilancia nunca auto-ejecuta: un disparo (rango alcanzado, kill criterion medible, earnings próximo) solo transiciona WAITING → ALERTED y reabre la decisión para juicio humano; máquina de estados WAITING → ALERTED → CONVERTED | ARCHIVED sin reversas automáticas.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-gap-finder-decisions-watchlist/proposal.md`                |

### Enunciado

La vigilancia nunca ejecuta operaciones por sí sola: cuando algo dispara (rango de precio alcanzado, kill criterion medible activado, o earnings a menos de 7 días), el único efecto es transicionar el `watchlist-item` de `WAITING` a `ALERTED` y reabrir la decisión para juicio humano — nunca se toca `decision.outcome` ni se crea o cierra una posición desde la vigilancia. El ciclo de vida completo es `WAITING → ALERTED → CONVERTED | ARCHIVED`, sin reversas automáticas: cada transición posterior a `ALERTED` la produce un acto humano explícito (`ENTER` → `CONVERTED`; `DISCARD` o archivado manual → `ARCHIVED`), nunca el cron.

### Casos exhaustivos

| #   | Estado inicial | Disparador | Origen de la transición | Estado final |
| --- | --------------- | ----------- | ------------------------- | -------------- |
| 1   | `WAITING` | precio en rango de interés | cron `GapFinderSurveillanceService.run()` | `ALERTED` |
| 2   | `WAITING` | kill criterion medible `TRIGGERED` | cron | `ALERTED` |
| 3   | `WAITING` | `nextEarnings` a ≤7 días | cron (`isEarningsNear`) | `ALERTED` |
| 4   | `WAITING` | nada dispara | cron | sin cambio (permanece `WAITING`) |
| 5   | `WAITING` o `ALERTED` | analista registra `ENTER` para la compañía | `RecordEnterHandler.convertActiveWatch` | `CONVERTED` |
| 6   | `WAITING` o `ALERTED` | analista registra `DISCARD` para la compañía | `RecordDiscardHandler.archiveActiveWatch` | `ARCHIVED` |
| 7   | (cualquiera activo) | acción manual «Archivar» en el panel | `decisions.page.ts` → mutación generada `updateWatchlistItemById` | `ARCHIVED` |
| 8   | `ALERTED` | ningún acto humano | cron (solo consulta `WAITING`, nunca vuelve a evaluar `ALERTED`) | sin cambio — no hay reversa automática a `WAITING` |
| 9   | `CONVERTED` / `ARCHIVED` | cualquier disparador | — | terminal: el cron nunca los consulta (solo trae `status: {eq: WAITING}`) |

### Asunciones a verificar

- **[ASUNCIÓN]**: la máquina de estados no está reforzada por una restricción de BD (`CHECK` o trigger) que impida una transición arbitraria vía el CRUD generado (p. ej. `PATCH` directo a `CONVERTED` sin pasar por `RecordEnterHandler`); la garantía hoy es de **convención**, sostenida porque solo estos tres puntos (dos handlers de juicio + una acción de UI) escriben `status`, y ninguno reintroduce un estado ya terminal. No hay guard runtime único que lo centralice.

### Implementa

- `backend/src/@app/gap-finder/shared/services/gap-finder-surveillance.service.ts:69-73` — el cron consulta **solo** `WAITING` (`where: { status: { eq: WAITING } }`); nunca toca `ALERTED`/`CONVERTED`/`ARCHIVED`
- `backend/src/@app/gap-finder/shared/services/gap-finder-surveillance.service.ts:107-146` — única transición que el servicio produce: `updateWatchlistItemByIdHandler.main({ id: item.id, status: ALERTED }, ...)` cuando `triggered` es verdadero; nunca escribe `decision.outcome` ni crea/cierra posición
- `backend/src/@app/gap-finder/judgment/application/enter/record-enter.handler.ts:97-122` — `convertActiveWatch`: WAITING\|ALERTED → `CONVERTED`, disparado únicamente por un `ENTER` humano
- `backend/src/@app/gap-finder/judgment/application/discard/record-discard.handler.ts:54-79` — `archiveActiveWatch`: WAITING\|ALERTED → `ARCHIVED`, disparado únicamente por un `DISCARD` humano
- `frontend/src/app/domains/admin/apps/gap-finder/workbench/features/decisions/decisions.page.ts:397-409` — `onArchiveWatch`: única transición manual desde la UI, usa la mutación **generada** `updateWatchlistItemById` (sin endpoint propio, design D6) para poner `status: 'ARCHIVED'`
- `cliter/gap-finder/watchlist-item.aurora.yaml:66-78` — enum `status` (`WAITING|ALERTED|CONVERTED|ARCHIVED`, default `WAITING`) y su semántica declarada en el esquema

### Tests

- `backend/src/@app/gap-finder/shared/services/gap-finder-surveillance.service.spec.ts` › `queries only WAITING watchlist items and OPEN positions`, `transitions WAITING to ALERTED when the live price is inside the interest range`, `transitions WAITING to ALERTED on a measurable kill-criterion trigger`, `transitions WAITING to ALERTED when earnings are within 7 days`, `does NOT alert when nothing triggers`, `never touches outcome or creates/closes positions`
- `backend/src/@app/gap-finder/judgment/application/enter/record-enter.handler.spec.ts` › `converts any WAITING|ALERTED watchlist item of the same company to CONVERTED, in the same tx`, `does nothing to the watchlist when there is no active watch for the company`
- `backend/src/@app/gap-finder/judgment/application/discard/record-discard.handler.spec.ts` › `archives any WAITING|ALERTED watchlist item of the same company, in the same tx`, `does nothing to the watchlist when the company has no active watch`
- `backend/test/acceptance/gap-finder/judgment.e2e-spec.ts` › `ENTER writes decision + position OPEN + ENTRY event, and CONVERTS the active watch of the company (design D6)`

### Reglas relacionadas

- **BR-GAPFINDER-021** — la conversión/archivado del watchlist ocurre dentro de la MISMA transacción atómica que la decisión que la origina (vive en [`decision.md`](./decision.md)).
- **BR-GAPFINDER-022** — el "kill criterion medible" que puede disparar `ALERTED` es exactamente el que evalúa el evaluador puro de esa regla (vive en [`decision.md`](./decision.md)).

