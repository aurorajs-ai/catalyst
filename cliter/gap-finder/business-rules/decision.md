---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/decision
last_updated: 2026-07-13
keywords:
  - decisión de inversión
  - investment decision
  - comentario obligatorio
  - mandatory comment
  - precio al decidir
  - priceAtDecision
  - decisión anclada al estudio
  - decision anchored to study
  - post-mortem
  - seguimiento sombra
  - shadow tracking
paths:
  - cliter/gap-finder/decision.aurora.yaml
  - backend/src/@app/gap-finder/decision/**
---

# Reglas de GapFinderDecision

> **Glosario**:
>
> - **Decisión**: veredicto humano sobre un estudio (DISCARD/WAIT/ENTER) — dato de primera clase del BC, no un apunte informal.
> - **Seguimiento sombra**: medición de retornos a 6/12/24 meses de TODA decisión (incluidos los descartes) vía decision-review, siempre desde `priceAtDecision`.

---

## BR-GAPFINDER-001 — Toda decisión exige comentario y queda anclada al estudio (study) que la motivó

| Campo     | Valor                                                               |
| --------- | ------------------------------------------------------------------- |
| Estado    | `active`                                                            |
| Severidad | `blocking`                                                          |
| Origen    | `openspec/changes/archive/2026-07-05-add-gap-finder-bc/proposal.md` |

### Enunciado

Una decisión no puede persistirse sin su motivo escrito (`comment`), sin el precio de la acción en el momento de decidir (`priceAtDecision`) ni sin referencia al estudio que la motivó (`studyId`): el post-mortem (FR-20) solo funciona si cada decisión dejó registrado su porqué con las palabras de entonces, y el seguimiento sombra (FR-24) mide todos los retornos desde ese precio.

### Casos exhaustivos

| #   | `comment`        | `priceAtDecision` | `studyId`           | Resultado                                                       |
| --- | ---------------- | ----------------- | ------------------- | --------------------------------------------------------------- |
| 1   | presente         | presente          | presente y válido   | La decisión se persiste                                          |
| 2   | ausente / `null` | presente          | presente            | Rechazada — la validación de nulabilidad generada devuelve 400   |
| 3   | presente         | ausente / `null`  | presente            | Rechazada — la validación de nulabilidad generada devuelve 400   |
| 4   | presente         | presente          | ausente / `null`    | Rechazada — la validación de nulabilidad generada devuelve 400   |
| 5   | presente         | presente          | UUID de study inexistente | Rechazada por integridad referencial en BD (ver Asunciones)      |

### Asunciones a verificar

- **[VERIFICAR caso 5]**: el CRUD generado no pre-valida la existencia del study; el rechazo llegaría como error de integridad referencial de Postgres (FK), no como 400 semántico. Confirmar la superficie exacta del error cuando exista el primer flujo hand-written que cree decisiones.

### Implementa

- `cliter/gap-finder/decision.aurora.yaml:30` (`studyId`, `nullable: false`), `:76` (`comment`, `nullable: false`), `:127` (`priceAtDecision`, `nullable: false`) — la fuente de verdad del esquema; la obligatoriedad se declara aquí y el CLI la propaga.
- `backend/src/@app/gap-finder/decision/infrastructure/drizzle/gap-finder-drizzle-decision.schema.ts:25,32,39` — columnas `study_id`, `comment` y `price_at_decision` con `.notNull()` en la tabla física.
- `backend/src/@app/gap-finder/decision/domain/gap-finder-decision.field-schema.ts` — `FieldSchema` generado con `nullable: false`; `@ApplySchema` en los handlers de create/update rechaza payloads sin estos campos antes de persistir.

Sin código de enforcement runtime propio más allá del CRUD generado: el bloqueo lo dan la validación de nulabilidad de `@ApplySchema` y las columnas NOT NULL. No existe aún lógica hand-written que cree decisiones.

### Tests

No hay tests hand-written de este agregado (el CRUD es 100% generado por el CLI y la Fase 1 no añadió lógica propia). La nulabilidad está cubierta por la cadena generada `@ApplySchema` + NOT NULL; el primer flujo hand-written que cree decisiones (motor de decisión, fase posterior) deberá traer su test citando esta regla.

### Reglas relacionadas

- **BR-GAPFINDER-004** — el estudio al que ancla la decisión es un snapshot inmutable: el ancla no puede cambiar de significado a posteriori.

---

## BR-GAPFINDER-021 — Registrar una decisión es atómico por outcome: WAIT escribe decisión + watchlist-item y ENTER escribe decisión + posición + evento ENTRY en una única transacción; no existen estados intermedios persistidos.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-gap-finder-decisions-watchlist/proposal.md`                |

### Enunciado

Registrar una decisión es atómico por outcome: `WAIT` escribe `decision` + `watchlist-item` (WAITING) y `ENTER` escribe `decision` + `position` (OPEN) + evento `ENTRY`, todo dentro de **una única transacción** Drizzle abierta por el compuesto `RecordDecisionHandler`. `DISCARD` escribe solo `decision` pero, en la misma transacción, archiva cualquier vigilancia activa de la compañía. No existen estados intermedios persistidos: si un escritor posterior falla, los anteriores de la misma transacción se revierten.

### Casos exhaustivos

| #   | Outcome | Escrituras en la transacción | Efecto lateral (misma tx) | Resultado si falla la última escritura |
| --- | ------- | ----------------------------- | -------------------------- | ---------------------------------------- |
| 1   | DISCARD | `decision` | Archiva watchlist WAITING\|ALERTED de la compañía | Rollback total; ninguna fila persiste |
| 2   | WAIT | `decision` + `watchlist-item` (WAITING) | — | Rollback total; ni decisión ni watchlist-item persisten |
| 3   | ENTER | `decision` + `position` (OPEN) + `position-event` (ENTRY) | Convierte watchlist WAITING\|ALERTED a CONVERTED | Rollback total (F2): decisión y posición ya escritas se revierten si el evento falla |
| 4   | validación previa (`assertValidInput`, per-outcome) falla | ninguna | ninguna | 400 antes de abrir la transacción — no hay tx que revertir |
| 5   | resolución de `priceAtDecision` falla (source down/rate-limited/sin precio) | ninguna | ninguna | 503 antes de abrir la transacción |

### Implementa

- `backend/src/@app/gap-finder/judgment/application/record-decision.handler.ts:56-83` — `main()`: validación pre-tx (`assertValidInput`), resolución de `priceAtDecision` pre-tx, `db.transaction(...)` única, dispatch por `outcome` con `handlerMeta.repositoryOptions.transaction` inyectado (`txMeta`)
- `backend/src/@app/gap-finder/judgment/application/discard/record-discard.handler.ts:24-79` — 1 escritura (`decision`) + `archiveActiveWatch` (archiva WAITING\|ALERTED → ARCHIVED) en la misma tx
- `backend/src/@app/gap-finder/judgment/application/wait/record-wait.handler.ts:20-59` — 2 escrituras (`decision` + `watchlist-item` WAITING) en la misma tx
- `backend/src/@app/gap-finder/judgment/application/enter/record-enter.handler.ts:37-123` — 3 escrituras (`decision` + `position` OPEN + `position-event` ENTRY) + `convertActiveWatch` (WAITING\|ALERTED → CONVERTED) en la misma tx

### Tests

- `backend/src/@app/gap-finder/judgment/application/record-decision.handler.spec.ts` › `dispatch by outcome` — DISCARD/WAIT/ENTER dispatchan al sub-handler correcto; outcome desconocido no persiste nada
- `backend/src/@app/gap-finder/judgment/application/discard/record-discard.handler.spec.ts` › `creates exactly ONE decision aggregate`, `archives any WAITING|ALERTED watchlist item of the same company, in the same tx`, `does nothing to the watchlist when the company has no active watch`
- `backend/src/@app/gap-finder/judgment/application/wait/record-wait.handler.spec.ts` › `creates a decision AND a watchlist-item WAITING within the given tx (handlerMeta)`, `links the watchlist-item to the decision that was just created`
- `backend/src/@app/gap-finder/judgment/application/enter/record-enter.handler.spec.ts` › `creates decision + position OPEN + position-event ENTRY, all within the given tx`, `converts any WAITING|ALERTED watchlist item of the same company to CONVERTED, in the same tx`
- `backend/test/acceptance/gap-finder/judgment.e2e-spec.ts` › `DISCARD writes exactly ONE aggregate: the decision, with the server-resolved priceAtDecision`, `WAIT writes decision + watchlist-item WAITING in the same transaction`, `ENTER writes decision + position OPEN + ENTRY event, and CONVERTS the active watch of the company (design D6)`, y la prueba de rollback real: `a LATER write failing inside the SAME transaction rolls back the EARLIER writes (ENTER: decision + position committed, position-event fails, atomicity gate F2)`

### Reglas relacionadas

- **BR-GAPFINDER-001** — `comment`/`priceAtDecision`/`studyId` obligatorios en toda decisión; esta regla (021) añade la atomicidad de los agregados secundarios por outcome.
- **BR-GAPFINDER-002** — los eventos de posición son append-only (vive en [`position-event.md`](./position-event.md)); el evento ENTRY que 021 crea nunca se actualiza ni se borra.

---

## BR-GAPFINDER-022 — Solo se evalúan kill criteria `auto: true` con `{metric, threshold, direction}` completos; la métrica se resuelve contra el último study de la compañía (o el precio live si `metric = price`); un criterio no medible NUNCA produce evaluación fabricada (`auto: false` = seguimiento manual).

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-gap-finder-decisions-watchlist/proposal.md`                |

### Enunciado

Solo se evalúan automáticamente los kill criteria con `auto: true` y `{metric, threshold, direction}` completos; `metric = 'price'` se resuelve contra el precio en vivo, cualquier otra métrica contra el último `study` de la compañía (por `studyDate` descendente). Un criterio no medible (datos incompletos, métrica ausente del estudio, o sin precio en vivo) produce siempre `UNMEASURABLE`, nunca una evaluación fabricada; un criterio `auto: false` es siempre `MANUAL` y jamás se evalúa.

### Casos exhaustivos

| #   | `auto`  | Campos `{metric,threshold,direction}` | Fuente del valor | Resultado |
| --- | ------- | -------------------------------------- | ----------------- | --------- |
| 1   | `false` | (irrelevante) | ninguna | `MANUAL` (nunca evaluado) |
| 2   | `true`  | incompletos (falta alguno) | ninguna | `UNMEASURABLE` |
| 3   | `true`  | completos, `metric: 'price'` | precio en vivo (`livePrice`) | `TRIGGERED`/`OK` según `direction` |
| 4   | `true`  | completos, `metric: 'price'`, sin precio en vivo (`null`) | — | `UNMEASURABLE` |
| 5   | `true`  | completos, métrica de estudio (p. ej. `netDebtEbitda`) presente en `latestStudy` | último `study` de la compañía | `TRIGGERED`/`OK` según `direction` |
| 6   | `true`  | completos, métrica ausente en `latestStudy` o sin `latestStudy` | — | `UNMEASURABLE` |
| 7   | `true`  | completos, valor numérico llega como string (`numeric` de Postgres, p. ej. `'4.5000'`) | normalizado vía `toFiniteNumber` | evaluado honestamente (no degrada) |
| 8   | `true`  | completos, valor no numérico o vacío | — | `UNMEASURABLE` (nunca coaccionado a `0`) |

### Implementa

- `backend/src/@app/gap-finder/judgment/domain/evaluators/kill-criteria.evaluator.ts:16-69` — `evaluateKillCriteria`/`evaluateEntry`: gate `auto`, gate de completitud, resolución `metric === 'price' ? livePrice : latestStudy?.[metric]`, comparación `direction`
- `backend/src/@app/gap-finder/judgment/domain/evaluators/to-finite-number.ts:9-20` — `toFiniteNumber`: normaliza `numeric` de Drizzle (string→number) sin coaccionar `''`/`null` a `0`
- `backend/src/@app/gap-finder/shared/services/gap-finder-surveillance.service.ts:69-170` — consumidor cron: un `getProfile` por ticker distinto; `resolveLatestStudy` (líneas 172-188) resuelve el último study vía `getStudiesHandler` con `order: [{field:'studyDate', dir:'desc'}], limit: 1`
- `backend/src/@app/gap-finder/judgment/application/surveillance-snapshot.handler.ts` — consumidor de vista en vivo; comparte el MISMO evaluador puro que el cron (design D3): la vista y el scheduler no pueden discrepar

### Tests

- `backend/src/@app/gap-finder/judgment/domain/evaluators/kill-criteria.evaluator.spec.ts` › `TRIGGERS an auto+complete criterion "above" against the latest study metric`, `resolves a study metric that arrives as a NUMERIC STRING (Drizzle returns numeric columns as strings)`, `a NON-numeric string study metric stays UNMEASURABLE (never coerced into a fake number)`, `does NOT trigger an auto+complete "above" criterion when the metric is below threshold`, `TRIGGERS a "below" direction criterion when the metric falls under threshold`, `resolves metric "price" against the live quote, not the study`, `a manual (auto: false) criterion is ALWAYS MANUAL, regardless of study or price data`, `an auto entry naming a metric ABSENT from the latest study is UNMEASURABLE, never fabricated`, `metric "price" with no live quote available is UNMEASURABLE`, `an auto entry missing threshold/direction is UNMEASURABLE (incomplete, never treated as manual)`, `no latest study at all degrades a study-metric auto entry to UNMEASURABLE`, más los casos null/undefined/array-vacío y de orden multi-entrada
- `backend/src/@app/gap-finder/shared/services/gap-finder-surveillance.service.spec.ts` › `transitions WAITING to ALERTED on a measurable kill-criterion trigger`, `stamps triggeredAt on the fired killCriteria entry ONLY when previously absent (idempotent)`, `does NOT re-stamp a killCriteria entry whose triggeredAt is already set`, `stamps a triggered kill criterion for an OPEN position WITHOUT touching the position itself`

### Reglas relacionadas

- **BR-GAPFINDER-004** — el estudio se lee de solo lectura como métrica; nunca se muta al evaluar el criterio (el "último study" es un snapshot inmutable; vive en [`study.md`](./study.md)).

