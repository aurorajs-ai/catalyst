---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/ai-usage
paths:
  - cliter/gap-finder/ai-usage.aurora.yaml
  - backend/src/@app/gap-finder/ai/application/budgeted-llm-provider.service.ts
last_updated: 2026-07-15
keywords:
  - contabilidad de IA
  - AI accounting
  - presupuesto
  - budget
  - hard cap
  - coste por llamada
  - cost per call
  - ai_usage
---

# Reglas de GapFinderAiUsage

> **Glosario**:
>
> - **AI usage**: libro contable append-only del consumo de IA — cada llamada al LLM deja una fila con proveedor, modelo, tarea, tokens y coste; el presupuesto mensual se calcula sumándolo.

---

## BR-GAPFINDER-029 — Contabilidad obligatoria del middleware de IA: toda llamada al LLM que consume tokens registra `ai_usage` sin excepción (proveedor/modelo/tarea/tokens/coste/run/promptVersion); el presupuesto se comprueba ANTES de ejecutar; el hard cap bloquea **solo tareas no críticas** (`BudgetExceededError`), las críticas se ejecutan pero **igual registran**; coste sin fila de tarifa (`ai_price`) = `costUsd` **null honesto**, nunca un 0 fabricado.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-15-add-gap-finder-ai-layer/proposal.md`                |

### Enunciado

El middleware `BudgetedLlmProviderService` (única implementación de `LlmProvider`, bind `GAP_FINDER_LLM_PROVIDER`) es el ÚNICO punto de entrada al LLM: ningún consumidor llama a un transport SDK directamente. Antes de despachar, resuelve `ai_task_config` por tarea y decide criticidad (`CRITICAL_TASKS`, catálogo en código); SOLO para tareas no críticas comprueba el presupuesto mensual (mes-a-fecha en UTC vs `gapFinder.ai.monthlyBudgetUsd`, con fallback a `AI_MONTHLY_BUDGET_USD` y fail-open con warn si ninguno está configurado) — si excede, lanza `BudgetExceededError` ANTES de llamar al proveedor (cero tokens gastados, cero fila `ai_usage`); las tareas críticas saltan el cap pero se ejecutan igual. Tras CUALQUIER despacho que produzca una respuesta con `usage` (crítica o no, con o sin fallback), el middleware SIEMPRE intenta persistir `ai_usage`: calcula el coste con una búsqueda de tarifa en dos pasos (`echoedModel` primero, `configuredModel` como alias de respaldo — el SDK devuelve un snapshot fechado que rara vez coincide con el alias sembrado en `ai_price`), redondea a escala `[12,6]`, y degrada a `costUsd: null` (nunca un 0 fabricado) si no hay tarifa vigente o si el propio cálculo falla. La escritura de `ai_usage` en sí está envuelta en un `try/catch` defensivo: si falla (p. ej. la base de datos no responde), el fallo se registra con `logger.error` — en voz alta, marcando explícitamente que se gastaron tokens sin registrarlos — pero NUNCA se propaga: la respuesta ya calculada se devuelve igual al caller. **Esta es una excepción de runtime deliberada y tolerada** a la contabilidad obligatoria (no un bug): prioriza no romper el flujo del caller sobre garantizar el 100% de las filas, pero nunca la oculta — el error queda en el log al nivel de severidad más alto.

### Casos exhaustivos

| #   | Contexto (criticidad / presupuesto / dispatch) | ¿Se llama al proveedor? | ¿Se escribe `ai_usage`? | Resultado |
| --- | ----------------------------------------------- | ------------------------ | -------------------------- | --------- |
| 1   | Tarea no crítica, mes-a-fecha < presupuesto | sí | sí | dispatch normal, `ai_usage` con `costUsd` calculado |
| 2   | Tarea no crítica, mes-a-fecha ≥ presupuesto (hard cap) | no | no | `BudgetExceededError` ANTES de despachar; cero tokens gastados, `logger.warn` |
| 3   | Tarea listada en `CRITICAL_TASKS` (v1: catálogo vacío, caso latente en código) | sí (bypass del budget check) | sí | el cap NUNCA bloquea una tarea crítica; la contabilidad igual se registra |
| 4   | Proveedor primario lanza `LlmDownError`/`LlmRateLimitedError` Y `ai_task_config.fallback` existe | sí (reintento único con fallback) | sí | `ai_usage` persiste `provider`/`model` del proveedor que REALMENTE respondió (el fallback) |
| 5   | Proveedor primario falla Y no hay `fallback` (o el error no es reintentable) | no (tras el intento fallido) | no | el error se propaga sin registrar fila — no hubo respuesta con `usage`, nada que contabilizar |
| 6   | Dispatch exitoso, pero el JSON de `completeJson` no valida contra el schema zod | sí | sí (ANTES de lanzar) | `ai_usage` se escribe PRIMERO (tokens gastados), luego se lanza `LlmInvalidJsonError` |
| 7   | Dispatch exitoso, pero `CostCalculatorService.computeCost` lanza | sí | sí | se captura, `logger.warn`, `costUsd` degrada a `null`; `ai_usage` SÍ se escribe — honestidad de coste, no la excepción tolerada |
| 8   | Dispatch exitoso, coste resuelto (o degradado a `null`), pero `createAiUsageHandler.main()` lanza (p. ej. escritura a BD falla) | sí | **NO** | **violación deliberada y ruidosa (excepción tolerada)**: `logger.error` explícito («tokens were spent but NOT recorded»), la fila NO se persiste, pero la respuesta se devuelve igual al caller |
| 9   | Ningún proveedor tiene fila `ai_price` vigente (ni `echoedModel` ni `configuredModel`) | sí | sí | `costUsd: null` persistido (sin-dato honesto); esa fila queda excluida de la suma mes-a-fecha |

### Implementa

- `backend/src/@app/gap-finder/ai/application/budgeted-llm-provider.service.ts:83-96` — resolución de `ai_task_config`, gate de criticidad, budget check SOLO para no-críticas, `BudgetExceededError` antes de despachar
- `backend/src/@app/gap-finder/ai/application/budgeted-llm-provider.service.ts:159-184` — `dispatchWithFallback`: un único reintento con `config.fallback` en `LlmDownError`/`LlmRateLimitedError`
- `backend/src/@app/gap-finder/ai/application/budgeted-llm-provider.service.ts:186-216` — `dispatchToProvider`: separa el modelo ECHOED (`result.model`) del `configuredModel` (alias primario o fallback)
- `backend/src/@app/gap-finder/ai/application/budgeted-llm-provider.service.ts:105-121` — coste envuelto en `try/catch`: fallo de `computeCost` degrada a `costUsd: null` con `logger.warn`
- `backend/src/@app/gap-finder/ai/application/budgeted-llm-provider.service.ts:123-147` — **la excepción tolerada**: escritura de `ai_usage` envuelta en `try/catch`; fallo → `logger.error`, sin re-lanzar
- `backend/src/@app/gap-finder/ai/application/cost-calculator.service.ts:41-71` — búsqueda de tarifa en dos pasos, `roundToScale(rawCost, 6)`, `null` si no hay fila
- `backend/src/@app/gap-finder/ai/application/budget-check.service.ts:35-48` — mes-a-fecha en límites UTC, fail-open + `logger.warn` sin presupuesto configurado
- `backend/src/@app/gap-finder/ai/domain/criticality/critical-tasks.ts:10-14` — catálogo `CRITICAL_TASKS` (vacío en v1) + `isCriticalTask`
- `cliter/gap-finder/ai-usage.aurora.yaml:120-129` — `excludedOperations` (incluye `sum`/`update`/`updateAndIncrement`/`upsert`): append-only, obliga al `SUM` en aplicación
- `cliter/gap-finder/ai-usage.aurora.yaml:73-80` — `costUsd` decimal[12,6] nullable

### Tests

- `backend/src/@app/gap-finder/ai/application/budgeted-llm-provider.service.spec.ts` › `resolves task config and dispatches to the transport matching ai_task_config.provider`, `blocks a non-critical task at/over budget with BudgetExceededError, never calling the provider or writing ai_usage`, `executes and records ai_usage for a successful call`, `F2 fix: passes BOTH the echoed model (SDK response) and the configured alias (ai_task_config) to CostCalculatorService.computeCost, but persists ai_usage.model as the ECHOED model`, `completeJson validates JSON with the zod schema and returns data`, `records ai_usage THEN throws LlmInvalidJsonError when the JSON is invalid (tokens were spent)`, `retries once with the fallback provider/model when the primary throws LlmDownError`, `propagates the error and writes no ai_usage row when there is no fallback and the primary fails`
- `backend/src/@app/gap-finder/ai/application/budgeted-llm-provider.service.spec.ts` › `F5 fix — defensive accounting on the success path` › `costCalculator.computeCost throwing degrades to costUsd:null (still records ai_usage, still returns the response)`, `createAiUsageHandler.main throwing does NOT fail the caller — the response is still returned` (test de la excepción tolerada, caso 8)
- `backend/src/@app/gap-finder/ai/application/cost-calculator.service.spec.ts` › `resolves the latest ai_price row (provider, model, greatest validFrom <= calledAt)`, `computes tokens/1e6 x perMtok summed over input/output/cached`, `rounds to scale [12,6] before returning (100/3-derived value must not exceed precision)`, `returns null (never 0) when no matching ai_price row exists`, `treats a null/undefined per-Mtok price component as 0 contribution, not a skip`, `falls back to the CONFIGURED alias when only that alias has a price row (SDK echoes a dated snapshot)`, `prefers the ECHOED model when BOTH the echoed model and the configured alias have a price row`, `returns null (honest) when NEITHER the echoed model nor the configured alias has a price row`
- `backend/src/@app/gap-finder/ai/application/budget-check.service.spec.ts` › `uses the operator-set key-value budget, ignoring env, and bounds the month-to-date read to the current UTC month`, `falls back to AI_MONTHLY_BUDGET_USD when the key-value is null`, `fails open (does not block) and reports budgetUsd: null when neither key-value nor env is configured`, `ignores rows with a null costUsd in the month-to-date sum (never counts a fabricated 0)`, `treats month-to-date >= budget as exceeded (boundary inclusive)`
- `backend/src/@app/gap-finder/ai/domain/criticality/critical-tasks.spec.ts` › `treats a task absent from CRITICAL_TASKS as non-critical`, `treats an unknown/arbitrary task as non-critical (default-non-critical invariant)`, `would treat a task added to CRITICAL_TASKS as critical`

### Reglas relacionadas

- **BR-GAPFINDER-030** — el consumidor piloto (`peer-curation`) que ejercita este middleware; su degradación nunca aborta el estudio. Vive en [`peer-group.md`](./peer-group.md).
- **BR-GAPFINDER-027** — mismo principio de honestidad («nada fabricado») aplicado al healthcheck de fuentes. Vive en [`source-registry.md`](./source-registry.md).

