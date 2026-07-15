---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/study-run
last_updated: 2026-07-15
keywords:
  - pipeline de estudio
  - study pipeline
  - orquestador
  - orchestrator
  - dedupe de estudio
  - study dedupe
  - FR-15
  - validación de ticker
  - ticker validation
  - study_run
  - lanzar estudio
paths:
  - cliter/gap-finder/study-run.aurora.yaml
  - backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts
  - backend/src/@api/gap-finder/pipeline/
---

# Reglas de negocio — gap-finder/study-run

Ciclo de vida del pipeline de estudio (orquestador `LaunchStudyHandler`, change
`add-gap-finder-study-pipeline`). El `study_run` es el registro observable de una
ejecución del pipeline; el resultado (el `study`) vive aparte.

---

## BR-GAPFINDER-016 — El dedupe de estudio reciente (FR-15) es un gate duro: <30 días sin `force` no encola

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-07-11-add-gap-finder-study-pipeline/proposal.md` |

### Enunciado

Si el ticker tiene un `study` con `studyDate` a menos de 30 días y el lanzamiento no lleva
`force=true`, el pipeline responde `SKIPPED` con `existingRecentStudy` (`studyId`, `studyDate`,
`verdict`) y **no crea `study_run`** — el front decide entre abrir el informe existente o relanzar
con `force`. El límite es exclusivo: exactamente 30 días **procede**. La condición del PRD "sin
earnings entre medias" queda **pendiente de una fuente de earnings** (v1 gatea solo por los 30
días; documentado, sin fabricar).

### Casos exhaustivos

| #   | Situación                                        | Resultado                                        |
| --- | ------------------------------------------------ | ------------------------------------------------ |
| 1   | Estudio de hace 12 días, `force=false`           | `SKIPPED` + `existingRecentStudy`; NO se crea run |
| 2   | Estudio de hace 12 días, `force=true`            | Gate ignorado; run `QUEUED` creado               |
| 3   | Estudio de hace exactamente 30 días              | Procede (límite exclusivo, `< 30`)               |
| 4   | Ticker sin fila en `company` (nunca ingerido)    | Procede — no hay dedupe posible                  |
| 5   | `company` existe pero sin estudios previos       | Procede                                          |

### Implementa

- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts:79-83` — el gate (lookup + ventana + force)
- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts:45` — la constante de la ventana (30 días)
- `isWithinRecentWindow` (mismo fichero) — normalización a medianoche UTC, comparación `< 30`

### Tests

- `launch-study.handler.spec.ts` › `FR-15 recent-study dedupe gate` — SKIPPED a 12 días, override con `force`, límite exacto de 30 días procede, sin company procede, sin estudio previo procede

---

## BR-GAPFINDER-017 — La existencia del ticker se valida en vivo contra la fuente: desconocido ⇒ 422 sin run

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-07-11-add-gap-finder-study-pipeline/proposal.md` |

### Enunciado

La validación de ticker del lanzamiento es contra la **fuente externa en vivo** (FMP
`/profile/{ticker}` vía el port `ProfileProvider`), nunca contra la tabla local `company`. Un
ticker que la fuente no reconoce (`SourceNotFoundError`) ⇒ **422** y **no se crea `study_run`**
(error del caller). Una fuente caída o rate-limited ⇒ **503** honesto (no es culpa del caller) y
tampoco crea run — jamás se colapsa en "ticker no reconocido".

### Casos exhaustivos

| #   | Respuesta de la fuente          | Resultado                       |
| --- | ------------------------------- | -------------------------------- |
| 1   | 404 (`SourceNotFoundError`)     | 422; NO se crea `study_run`      |
| 2   | Caída (`SourceDownError`)       | 503; NO se crea `study_run`      |
| 3   | Rate-limited                    | 503; NO se crea `study_run`      |
| 4   | Perfil válido                   | Pasa al gate de dedupe (BR-016)  |

### Implementa

- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts:77` — el gate corre PRIMERO, antes del dedupe
- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts:214-230` — mapeo tipado (`SourceNotFoundError`→422, down/rate-limited→503)

### Tests

- `launch-study.handler.spec.ts` › `live ticker validation gate` — 422 sin run, 503 caída sin run, 503 rate-limited sin run, ticker válido procede

---

## BR-GAPFINDER-018 — El `study_run` refleja EJECUCIÓN, no resultado

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `informational`                                                                  |
| Origen    | `openspec/changes/archive/2026-07-11-add-gap-finder-study-pipeline/proposal.md` |

### Enunciado

`study_run.studyId` solo se rellena en la transición a `DONE` (paso PERSISTENCE); un run `FAILED`
o en curso lo deja `NULL` (`FAILED` lleva además `error` y `finishedAt`; los estados terminales
ponen `currentStep: null`). `origin` es obligatorio (`MANUAL` para lanzamientos desde la vista).
El orquestador escribe **solo los pasos con trabajo real detrás** (INGESTION, CALCULATION,
PERSISTENCE) — PEERS, SENTIMENT y AI_ANALYSIS no se escriben nunca hasta que sus capas existan:
el progreso jamás se finge.

### Casos exhaustivos

| #   | Momento                              | Estado del run                                          |
| --- | ------------------------------------ | -------------------------------------------------------- |
| 1   | Creación (gate superado)             | `QUEUED`, `studyId: null`, `origin` obligatorio          |
| 2   | Pipeline completa                    | `DONE`, `studyId` poblado, `finishedAt`, `currentStep: null` |
| 3   | Fallo en cualquier paso              | `FAILED`, `error` poblado, `studyId: null`, sin medio-estados |
| 4   | Pasos sin capa (PEERS/SENTIMENT/AI)  | Nunca aparecen en `currentStep`                          |

### Implementa

- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts:89-96` — creación `QUEUED` con `origin` y `studyId: null`
- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts:184-186` — transición `DONE` + `studyId`
- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts:198` — transición `FAILED` + `error`

### Tests

- `launch-study.handler.spec.ts` › `background pipeline (runPipeline)` — transiciones INGESTION→CALCULATION→PERSISTENCE→DONE+studyId, nunca escribe PEERS/SENTIMENT/AI_ANALYSIS, fallo de ingesta/compute → FAILED sin re-throw ni medio-estados

---

## BR-GAPFINDER-028 — Crash-recovery del janitor: un `study_run` en estado no-terminal (`QUEUED`/`RUNNING`) cuyo `updatedAt` es más antiguo que `STALE_RUN_MINUTES` se transiciona a `FAILED` con `error: 'timeout/crash janitor'`, preservando BR-GAPFINDER-018 (`studyId` `NULL`, `finishedAt` fijado, `currentStep: null`); un run fresco dentro del umbral NUNCA se toca (evita cerrar un run legítimamente en curso); la operación es idempotente (un run ya `FAILED`/`DONE` nunca se re-procesa) y solo el janitor la ejecuta

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-15-add-gap-finder-system-health/proposal.md`                |

### Enunciado

El janitor barre `study_run` en `QUEUED`/`RUNNING` (no borrados) cuyo `updatedAt` es más antiguo que `STALE_RUN_MINUTES` (30 minutos) y los transiciona a `FAILED` con `error: 'timeout/crash janitor'`, `finishedAt: now`, `currentStep: null`, dejando `studyId` intacto (sigue `NULL`) — exactamente la semántica que BR-GAPFINDER-018 ya prevé para un fallo. El umbral se mide contra `updatedAt` (no `startedAt`), así que un run que avanza pasos nunca se barre por error; la comparación es estricta (`updatedAt < cutoff`), y la operación es idempotente porque solo se consultan estados no-terminales — un run ya `DONE`/`FAILED` nunca vuelve a aparecer en el barrido.

### Casos exhaustivos

| #   | Estado / antigüedad de `updatedAt` | ¿Se barre? | Resultado |
| --- | ---------------------------------- | ---------- | --------- |
| 1   | `RUNNING`, `updatedAt` más antiguo que 30 min | sí | `FAILED`, `error: 'timeout/crash janitor'`, `finishedAt: now`, `currentStep: null`, `studyId` sin tocar (`NULL`) |
| 2   | `QUEUED`, `updatedAt` más antiguo que 30 min (proceso cayó antes de pasar a RUNNING) | sí | mismo tratamiento que el caso 1 — mismo huérfano, `studyId` ya era `NULL` (BR-018 caso 1) |
| 3   | `RUNNING`/`QUEUED` con `updatedAt` dentro del umbral (run legítimamente en curso) | no | sin cambios — nunca se toca un run fresco |
| 4   | `DONE` o `FAILED` (estado terminal), sea cual sea su antigüedad | no | ni siquiera se consulta (`WHERE status IN (QUEUED, RUNNING)`) — idempotencia garantizada por diseño de la query |
| 5   | Escritura de un run individual falla (error de handler) | se loguea (`logger.warn`) y continúa con el resto | los demás runs del barrido se procesan igual — sin transacción multi-fila, sin rollback cruzado |
| 6   | `updatedAt` es `null`/no parseable | no se barre | `Number.isNaN(updatedAt)` excluye la fila del filtro — nunca se actúa sobre un dato ambiguo |

### Asunciones a verificar

- **[ASUNCIÓN]**: el caso 6 (`updatedAt` null/no parseable) es un caso defensivo del código (guarda `Number.isNaN`) más que un escenario de negocio realista: `updatedAt` lo mantiene el auditing automático del módulo (`cliter/gap-finder/study-run.aurora.yaml`, citado en `design.md` §"Fuentes verificadas"). Se documenta porque el código lo maneja explícitamente y un test podría ejercitarlo, pero no hay evidencia de que ocurra en producción.

### Implementa

- `backend/src/@app/gap-finder/shared/services/gap-finder-study-run-janitor.service.ts:16` — `STALE_RUN_MINUTES = 30`, constante **exportada** (única fuente de verdad, consumida también por el agregador de pipeline)
- `backend/src/@app/gap-finder/shared/services/gap-finder-study-run-janitor.service.ts:18-21` — `NON_TERMINAL_STATUSES = [QUEUED, RUNNING]`
- `backend/src/@app/gap-finder/shared/services/gap-finder-study-run-janitor.service.ts:51-62` — `run()`: consulta solo no-terminales, filtra por `updatedAt < staleCutoff` con guarda `Number.isNaN`
- `backend/src/@app/gap-finder/shared/services/gap-finder-study-run-janitor.service.ts:66-80` — transición por fila: `status: FAILED`, `error: 'timeout/crash janitor'`, `finishedAt: now`, `currentStep: null` (`studyId` NO se incluye en el patch → permanece intacto); try/catch por fila (sin rollback cruzado)
- `backend/src/@app/gap-finder/shared/services/gap-finder-study-run-janitor.scheduler.ts:23` — advisory lock `265417839` (nuevo, distinto de los reservados)
- `backend/src/@app/gap-finder/system-health/application/system-health.handler.ts:4` — `import { ..., STALE_RUN_MINUTES } from '@app/gap-finder/shared/services'` — el agregador de la fila de pipeline importa la MISMA constante (única fuente de verdad, nunca duplicada)
- `backend/src/@app/gap-finder/system-health/domain/aggregate-system-health.ts:118-143` — `aggregateStuckRuns(nonTerminalRuns, staleRunMinutes, now)`: mismo criterio de corte que el janitor, recibido por parámetro

### Tests

- `backend/src/@app/gap-finder/shared/services/gap-finder-study-run-janitor.service.spec.ts` › `queries only non-terminal, non-deleted runs (QUEUED/RUNNING)`, `sweeps a stale RUNNING run to FAILED preserving BR-018 (studyId stays NULL)`, `sweeps a stale QUEUED run too (crashed before transitioning to RUNNING)`, `does NOT touch a fresh run within the STALE_RUN_MINUTES window`, `one failed write does not roll back the others (independent, idempotent per-row)`
- `backend/src/@app/gap-finder/system-health/domain/aggregate-system-health.spec.ts` › `includes ONLY runs older than staleRunMinutes (a fresh run is excluded)`, `FAILS if the threshold were duplicated/desynced from the janitor (regression guard)`
- `backend/test/acceptance/gap-finder/system-health.e2e-spec.ts` › `pipeline.stuckRuns contains ONLY the stale run — the janitor threshold (@rule BR-GAPFINDER-028)`

### Reglas relacionadas

- **BR-GAPFINDER-018** — el janitor PRESERVA exactamente esta semántica (`studyId` NULL, `finishedAt` fijado, `currentStep: null` en estados terminales); esta regla es la aplicación de BR-018 por un supervisor externo, no una excepción. Vive en este mismo archivo.
- **BR-GAPFINDER-016 / BR-GAPFINDER-017** — acotan honestamente lo que este barrido (y el conteo de `stuckRuns`/`recentFailures` que lo importa) puede ver: los fallos de gate (dedupe, ticker desconocido) nunca crean `study_run`, así que nunca aparecen aquí. Viven en este mismo archivo.
- **BR-GAPFINDER-027** — mismo principio rector de honestidad («nada fabricado») aplicado al healthcheck de fuentes; vive en [`source-registry.md`](./source-registry.md).

