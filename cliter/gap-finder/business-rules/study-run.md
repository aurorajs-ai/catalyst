---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/study-run
last_updated: 2026-07-11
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
