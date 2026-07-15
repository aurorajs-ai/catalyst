---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/peer-group
paths:
  - cliter/gap-finder/peer-group.aurora.yaml
  - backend/src/@app/gap-finder/ai/application/peer-curation.service.ts
last_updated: 2026-07-15
keywords:
  - curación de peers
  - peer curation
  - comparables
  - peers
  - descarte de peer
  - peer discard
---

# Reglas de GapFinderPeerGroup

> **Glosario**:
>
> - **Peer group**: conjunto de comparables de una compañía resuelto por la fuente (stock-peers + overrides); la curación por IA solo puede podar ese conjunto, nunca ampliarlo.

---

## BR-GAPFINDER-030 — La curación de peers nunca inventa: la curación por IA solo puede **descartar** (`isActive=false`) o **comentar** (`curationReason`) candidatos **ya resueltos**; un resultado que referencia un ticker fuera del conjunto candidato se **ignora**; fallo del LLM / `BudgetExceeded` / JSON inválido ⇒ **degradación** (peers sin curar, pipeline continúa a CALCULATION), nunca aborta el estudio.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-15-add-gap-finder-ai-layer/proposal.md`                |

### Enunciado

La curación de peers por IA (`PeerCurationService.curate`, único consumidor piloto de `ai/`) solo puede **podar** el conjunto de candidatos que la ingesta ya resolvió — nunca lo amplía. El LLM recibe el ticker objetivo y los candidatos YA resueltos y devuelve `[{ticker, keep, reason}]`; por cada resultado, si el `ticker` no está en `candidatesByTicker` se IGNORA silenciosamente (`logger.warn`) — el código no confía en el prompt (que ya lo prohíbe), valida contra el conjunto real. `keep=false` marca `isActive=false` + `curationReason=reason`; `keep=true` solo persiste `curationReason` (comentario, `isActive` intacto). El `reason` se valida con zod (`min(1).max(500)`, alineado con `peer_group.curationReason` varchar(500)) sobre TODA la respuesta — un solo `reason` de más de 500 caracteres invalida el LOTE ENTERO (`LlmInvalidJsonError`, capturado antes de escribir nada), evitando curación parcial silenciosa a mitad de bucle. Cualquier fallo catalogado del LLM (proveedor caído tras agotar el fallback, presupuesto excedido, JSON inválido) se degrada dentro de `PeerCurationService`: se loguea un warning y los candidatos quedan SIN TOCAR; el pipeline nunca aborta el estudio por un fallo de curación (síntoma observable: `curationReason` permanece `null`).

### Casos exhaustivos

| #   | Resultado del LLM / contexto | ¿ticker en el conjunto candidato? | Acción sobre `peer_group` | Resultado |
| --- | ----------------------------- | ---------------------------------- | --------------------------- | --------- |
| 1   | `{ticker: X, keep: false, reason}`, X candidato real | sí | `isActive=false`, `curationReason=reason` | descartado con motivo persistido |
| 2   | `{ticker: X, keep: true, reason}`, X candidato real | sí | `curationReason=reason` únicamente | comentado, `isActive` sin cambio |
| 3   | `{ticker: Y, ...}`, Y NO está en el conjunto candidato (peer inventado) | no | ninguna — se ignora | `logger.warn`; NUNCA se crea ni modifica una fila fuera del conjunto (nunca inventa) |
| 4   | Un resultado del lote tiene `reason` > 500 caracteres | — | ninguna sobre TODO el lote | `LlmInvalidJsonError` (zod falla); el lote entero se descarta ANTES de tocar la BD, incluso los `reason` válidos del mismo array |
| 5   | `candidates.length === 0` (compañía sin peers activos) | — | ninguna | `curate()` retorna de inmediato, no llama al LLM (cero tokens, cero `ai_usage`) |
| 6   | `LlmProviderUnavailableError` / `LlmRateLimitedError` / `BudgetExceededError` / `LlmInvalidJsonError` | — | ninguna | degradación: `logger.warn`, retorna sin lanzar — candidatos quedan como los dejó la ingesta |
| 7   | Error NO catalogado (inesperado) | — | — | NO se degrada aquí — se propaga (`throw error`); el segundo nivel de defensa (`LaunchStudyHandler.curatePeers`) lo captura y loguea, sin revertir lo ya escrito en el paso |

### Implementa

- `backend/src/@app/gap-finder/ai/application/peer-curation.service.ts:102-104` — `candidatesByTicker` construido desde los candidatos YA resueltos (guarda de invención)
- `backend/src/@app/gap-finder/ai/application/peer-curation.service.ts:137-146` — bucle: ticker fuera del conjunto → `continue` + `logger.warn`, nunca crea/actualiza fila
- `backend/src/@app/gap-finder/ai/application/peer-curation.service.ts:148-154` — `keep=false` → `isActive:false`+`curationReason`; `keep=true` → solo `curationReason`
- `backend/src/@app/gap-finder/ai/application/peer-curation.service.ts:44-49` — schema zod `PeerCurationResultSchema` (`reason.min(1).max(500)`), validación atómica del lote
- `backend/src/@app/gap-finder/ai/application/peer-curation.service.ts:108-135` — captura de errores catalogados → degradación; cualquier otro error se propaga
- `backend/src/@app/gap-finder/ai/application/peer-curation.service.ts:79-90` — `canCurate()`: probe barato de `ai_task_config` (BR-GAPFINDER-018)
- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts:248-303` — `curatePeers`: carga peers activos + tickers, delega en `curate`, segundo nivel de try/catch de defensa en profundidad
- `cliter/gap-finder/peer-group.aurora.yaml:81-86` — campo `curationReason` varchar(500) nullable

### Tests

- `backend/src/@app/gap-finder/ai/application/peer-curation.service.spec.ts` › `resolves true when ai_task_config has a row for peer-curation (cheap DB read, no LLM call)`, `resolves false (never throws) when there is no ai_task_config row for peer-curation`, `propagates an unexpected (non-LlmDownError) failure instead of masking it as "not configured"`, `discards a candidate (keep=false): isActive=false + curationReason`, `keeps a candidate with comment (keep=true): curationReason only, isActive untouched`, `ignores a result whose ticker is not in the candidate set (never invents peers)`, `degrades atomically (F1): a >500-char reason anywhere in the batch fails schema validation and NO candidate is written, not even the ones with a valid reason`
- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.spec.ts` › `loads the active peer_group candidates and calls PeerCurationService.curate`, `a curation degradation (PeerCurationService rejects unexpectedly) still reaches DONE`
- `backend/test/acceptance/gap-finder/ai-peer-curation.e2e-spec.ts` › `curates peers: discard sets isActive=false + curationReason, keep sets curationReason only, invented ticker ignored`, `degrades on LLM failure: peers left uncurated, no throw, run still reaches DONE`

### Reglas relacionadas

- **BR-GAPFINDER-029** — la contabilidad obligatoria del middleware que esta curación ejercita. Vive en [`ai-usage.md`](./ai-usage.md).
- **BR-GAPFINDER-018** — el gate `canCurate()` que decide si PEERS se escribe como `currentStep` antes de invocar esta curación. Vive en [`study-run.md`](./study-run.md).

