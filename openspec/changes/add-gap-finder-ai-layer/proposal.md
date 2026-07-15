## Why

El **Valuation Gap Finder** tiene su espina dorsal de dominio construida (ingesta FMP/FRED → motor de valoración → backtesting) y, en Fase 1, los **agregados de IA ya sembrados** como CRUD generados (`ai_usage`, `ai_task_config`, `ai_price`) — pero **cero código que los use**. El PRD (§4.6, FR-27..30) exige un **puerto `LlmProvider` intercambiable** con adaptadores Anthropic/OpenAI, **contabilidad de consumo obligatoria** (todo lo que llama al LLM registra `ai_usage`) y **presupuesto mensual con hard cap**. Hoy nada de eso existe: no hay puerto, no hay adaptadores, no hay middleware de presupuesto, y el pipeline de estudio escribe honestamente solo INGESTION→CALCULATION→PERSISTENCE porque **PEERS/SENTIMENT/AI_ANALYSIS aún no tienen capa detrás** (BR-GAPFINDER-018, «hasta que sus capas existan»).

Esta es la **change A de la Fase 4** (dos changes). Construye la **capa IA reutilizable** y la estrena con **UN consumidor piloto real**: la **curación de peers** (FR-03). La vista de costes IA (V7) sobre datos reales es una **change posterior** — primero hay que generar consumo real que medir. El piloto se elige para hacer honesto un paso del pipeline que hoy está vacío: la curación convierte **PEERS** en un paso con trabajo real detrás, sin fingir SENTIMENT ni AI_ANALYSIS.

El piloto es deliberadamente acotado: una llamada `completeJson` corta con contrato `{ ticker, keep, reason }`. El LLM solo puede **descartar o comentar** candidatos de peer **ya resueltos** por la ingesta — **nunca inventa peers nuevos**. Es el caso de uso mínimo que ejercita el puerto completo (resolución de config por tarea, JSON mode con esquema zod, contabilidad, presupuesto, coste) contra un flujo existente, con degradación honesta si el LLM cae.

## What Changes

- **Nueva submódulo `ai/` hand-authored** dentro del BC gap-finder del backend (`backend/src/@app/gap-finder/ai/`), hermano de `sources/` y `ingestion/`. Es infraestructura del BC (consume los puertos/dominio del propio gap-finder), NO un BC nuevo ni un cross-BC.

- **Puerto `LlmProvider` (NORMATIVO, PRD §4.6)**: `id`, `capabilities { jsonMode, webSearch, promptCache, batch }`, `complete(req)`, `completeJson<T>(req, schema: ZodSchema<T>)`. Token `Symbol` co-localizado (calque de `sources/infrastructure/ports/`). Se diseñan los tipos que el PRD NO define: `LlmRequest`, `LlmResponse`, `LlmJsonResponse<T>`, `LlmMessage`, `LlmUsage` (ver design.md D1).

- **Adaptadores SDK oficiales** (`@anthropic-ai/sdk` + `openai`), cada uno en su propia submódulo aislada (`ai/infrastructure/adapters/{anthropic,openai}/`). Los SDK **nunca** se re-exportan por los barrels core del BC (precedente Azure/storage-account), garantizado con un test de aislamiento de SDK. **Ambos proveedores se registran vivos simultáneamente** y se seleccionan por tarea desde `ai_task_config` (patrón multi-proveedor `useExisting` de FMP/FRED, **NO** el punto de composición mono-proveedor de `@config`).

- **Middleware de uso obligatorio** (`BudgetedLlmProviderService`, implementa `LlmProvider`): es el ÚNICO `LlmProvider` que inyectan los consumidores. Resuelve `ai_task_config` por tarea → selecciona proveedor/modelo → **consulta presupuesto ANTES de ejecutar** (hard cap ⇒ `BudgetExceededError` en tareas no críticas) → despacha al transport SDK → **calcula coste** (resuelve `ai_price`, redondea a `[12,6]`) → **persiste `ai_usage`** → devuelve la respuesta. La contabilidad no es opcional (ver design.md D4, D6).

- **Presupuesto en tools key-value** (`gapFinder.ai.monthlyBudgetUsd`, tipo NUMBER), sembrado al boot vía `TOOLS_KEY_VALUE_SEEDER` (calque V8 system-health), editable sin redeploy; env `AI_MONTHLY_BUDGET_USD` como **default de fallback** cuando el operador no ha fijado la key (ver design.md D5).

- **Zod** (dependencia nueva, NORMATIVA por la firma `completeJson<T>(req, schema: ZodSchema<T>)`), con uso **acotado a la frontera JSON del LLM** — no se introduce en la validación de ingesta (que sigue con reglas a mano).

- **Consumidor piloto: curación de peers** (`ai/application/peer-curation.service.ts`), cableado en el paso **PEERS** del pipeline entre la resolución de peers de la ingesta y el cálculo. El LLM recibe target + candidatos ya resueltos y devuelve `[{ ticker, keep, reason }]`; `keep=false` ⇒ `peer_group.isActive=false`; el `reason` se persiste en un campo nuevo `curationReason`. Resultados que referencian un ticker **fuera** del conjunto candidato se **ignoran** (nunca inventa peers).

- **Un campo nuevo `curationReason`** (varchar, nullable) en `peer-group.aurora.yaml` para persistir el motivo del LLM (el doc n8n exige conservar la razón de Claude). Implica `catalyst generate` + reconciliación `.origin` (ver design.md D8 e Impact).

## In scope

- La submódulo `ai/` completa: puerto `LlmProvider` + tokens, tipos request/response, taxonomía de errores tipada, transport interno + registro multi-proveedor.
- Adaptadores Anthropic y OpenAI (SDK oficiales), ambos registrados vivos, con test de aislamiento de SDK.
- El middleware `BudgetedLlmProviderService`: resolución de tarea + fallback, budget check + hard cap, cálculo de coste (`ai_price` + redondeo), persistencia `ai_usage`.
- Seeding de la key de presupuesto (`gapFinder.ai.monthlyBudgetUsd`) vía `TOOLS_KEY_VALUE_SEEDER` + fallback a `AI_MONTHLY_BUDGET_USD`.
- Módulo de prompts en código (constante + `PROMPT_VERSION`) para la tarea de curación, threadeado a `ai_usage.promptVersion`.
- Catálogo de criticidad de tareas en código (curación = no crítica).
- El consumidor piloto de curación de peers cableado en el paso PEERS del pipeline, con degradación honesta.
- El campo `curationReason` en `peer-group.aurora.yaml` + regeneración + reconciliación `.origin`.
- Registro de los dos proveedores en el bloque MANUALLY-MAINTAINED de `gap-finder.module.ts`.
- Tests: unitarios (fake `LlmProvider`), adaptadores SDK con transport mockeado, aislamiento de SDK, e2e del paso PEERS con proveedor fake. **Nunca llamadas LLM reales en CI** (ver design.md D9).

## Out of scope (diferido)

- **Vista V7 de costes IA**: la change B de la Fase 4, sobre los datos reales que esta genera. La contabilidad `ai_usage` (mes-a-fecha, umbral) queda **registrada** para que V7 la muestre; esta change no construye UI.
- **Otras tareas de IA**: informe narrativo, tesis de sector, sentimiento, AI_ANALYSIS. El catálogo v1 tiene **una** tarea (peer-curation). SENTIMENT y AI_ANALYSIS siguen SIN escribirse en el pipeline (BR-018 intacto para ellos).
- **Capacidad webSearch**: `capabilities.webSearch` se modela en el puerto pero v1 NO la usa (la curación no busca web). Degradación por capacidad = diseño, no uso.
- **Registro de prompts** (`contracts/prompts/`, prompts en BD, versionado completo): v1 usa constantes en código. Fuera de alcance.
- **Alertas Telegram / umbral accionable** (FR-29 umbral, FR-37): v1 implementa **solo el hard cap**. El umbral se registra conceptualmente pero no dispara notificación (no hay integración Telegram).
- **UI de administración de `ai_task_config`**: se usa el CRUD generado existente; no se construye vista de analista.
- **`updateById` de `ai_usage`**: vestigio del CLI (no se puede excluir aún); el código nunca lo llama — `ai_usage` es append-only por convención.
- **Columnas dedicadas de `prompt_version`/`model_id`/`provider` en el informe** (FR-30): el piloto NO escribe informes; la convención v1 es el **join por `ai_usage.studyRunId`** (honesto). Columnas en `study` diferidas a la tarea narrativa (ver design.md D7).

## Program context (Fase 4)

| Change | Alcance |
| --- | --- |
| **A (ESTA)** | Capa `LlmProvider` (puerto + Anthropic/OpenAI + middleware de presupuesto obligatorio) + piloto real (curación de peers en el paso PEERS) |
| B | Vista V7 de costes IA sobre los datos reales que A genera + (posiblemente) tareas IA adicionales |

## Business rules affected

Consultado `cliter/gap-finder/business-rules/` vía `cliter/business-rules-index.json`. BCs afectados: **gap-finder** (intra-BC). Próximo ID libre: **BR-GAPFINDER-029**.

- **MANTIENE BR-GAPFINDER-016** (dedupe de estudio) y **BR-GAPFINDER-017** (validación de ticker en vivo): el piloto vive DENTRO del pipeline, después de los dos gates; no los altera.
- **EXTIENDE BR-GAPFINDER-018** (`study_run` refleja ejecución, no resultado): esta change **activa la cláusula de escape** de la propia regla («PEERS/SENTIMENT/AI_ANALYSIS no se escriben nunca **hasta que sus capas existan**»). El piloto hace que PEERS **tenga capa** → se escribe `currentStep: PEERS`, pero SOLO cuando la curación es realmente resoluble (`ai_task_config` existe para la tarea) — si no hay fila de configuración, la curación es un no-op garantizado y PEERS **no se escribe en absoluto** (honestidad: `study_run` nunca reclama trabajo que no puede ocurrir). SENTIMENT y AI_ANALYSIS **siguen sin escribirse** (su capa no existe). No es contradicción: es la evolución que la regla anticipó — case #4 de su tabla (PEERS) sale del conjunto «nunca escrito» y su bullet de Tests se amplía con el caso "sin `ai_task_config`". La redacción exhaustiva (enunciado + tabla) se completa en `/business-rules:promote`, que aplicará esta extensión sobre BR-GAPFINDER-018 en vez de crear una regla nueva.
- **NUEVA BR-GAPFINDER-029** (agregado `ai-usage`) — *Contabilidad obligatoria del middleware*: toda llamada al LLM que consume tokens registra `ai_usage` sin excepción (proveedor/modelo/tarea/tokens/coste/run/promptVersion); el presupuesto se comprueba ANTES de ejecutar; el hard cap bloquea **solo tareas no críticas** (`BudgetExceededError`), las críticas se ejecutan pero **igual registran**; coste sin fila de tarifa (`ai_price`) = `costUsd` **null honesto**, nunca un 0 fabricado.
- **NUEVA BR-GAPFINDER-030** (agregado `peer-group`) — *La curación de peers nunca inventa*: la curación por IA solo puede **descartar** (`isActive=false`) o **comentar** (`curationReason`) candidatos **ya resueltos**; un resultado que referencia un ticker fuera del conjunto candidato se **ignora**; fallo del LLM / `BudgetExceeded` / JSON inválido ⇒ **degradación** (peers sin curar, pipeline continúa a CALCULATION), nunca aborta el estudio.

Se **declaran** aquí; se cristalizan POST-archive vía `/business-rules:promote` (requieren enunciado + tabla exhaustiva a mano).

## Harness rules applicable

Consultado `cliter/harness-rules-index.json`. Paths tocados: `backend/src/@app/gap-finder/**`, `backend/src/@api/gap-finder/gap-finder.module.ts`, `cliter/gap-finder/*.aurora.yaml`.

- **HR-BRIDGES-001 — COMPLY (blocking, `src/@app/**`)**: la submódulo `ai/` es **intra-BC** — implementa/consume los puertos y el dominio del **propio** gap-finder; todos sus imports son same-`bc` (`@app/gap-finder/...`). El único acceso cross-BC es la key-value de `tools`, y va por su **puerto bridge** (`TOOLS_KEY_VALUE_CONFIG` / `TOOLS_KEY_VALUE_SEEDER` de `@bridges/tools/key-value/ports`), que es exactamente el mecanismo permitido. No se crea un `@app/gap-finder-ai/` hermano (eso sí violaría la regla).
- **HR-CODEGEN-001 — COMPLY (blocking, `src/@app/**` + `cliter/**`)**: `ai/` es NET-NEW hand-authored (sin cabecera `@aurora-catalyst-generated`), no un shadow de un generado. Los CRUD generados de `ai-usage`/`ai-task-config`/`ai-price` **no se tocan**; el middleware los consume por sus handlers generados (`GapFinderCreateAiUsageHandler`, patrón `.main(fields, handlerMeta)`). El campo `curationReason` se añade **en el YAML** y se regenera (schema-first), no se parchea el generado a mano; el `.origin` resultante se reconcilia.
- **HR-MODES-001 — COMPLY (informational)**: Framework-adjacent pero con caso de uso inminente y real — el puerto/middleware NO es generalización especulativa: tiene UN consumidor concreto en esta misma change y la V7 (change B) inminente. No se añade webSearch ni prompt-registry por si acaso (YAGNI).
- **HR-ACL-001 — COMPLY (blocking, content-guard)**: sin `as unknown as` double cast. Los tipos del SDK se aíslan en su transport; la frontera al dominio se cruza con tipos propios + zod (validación runtime real), no con casts ciegos.

Ninguna otra HR gobierna en sustancia (sin tocar `@aurora/**` backend fuera del BC, sin `@config`, sin frontend).

## Security gate

**FIRES.** El diff toca la **superficie de seguridad**: (1) **nuevos secretos** — `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` (SOPS + `ConfigService`, patrón inerte FMP/FRED: adaptador sin key no rompe boot, la llamada falla tipada); (2) **nuevo egress de red** a Anthropic/OpenAI desde el backend; (3) **control de presupuesto/coste** (una falla de contabilidad o de hard cap es gasto no controlado). No toca autenticación/autorización directamente, pero el manejo de secretos + egress + budget cap es superficie suficiente. `/security-review` se ejecuta en fresh context ANTES del gate de tier (judgment-day) y se arreglan los hallazgos confirmados. Materializado como tarea por `openspec/config.yaml`.

## Impact

- **Código backend (aditivo, intra-BC)**:
  - `backend/src/@app/gap-finder/ai/` — submódulo nuevo completo (domain/ports, domain/errors, domain/prompts, domain/criticality, application/*, infrastructure/adapters/{anthropic,openai}/).
  - `backend/src/@api/gap-finder/gap-finder.module.ts` — spread de `AnthropicProviders` + `OpenAiProviders` + providers de `ai/` en el bloque MANUALLY-MAINTAINED (calque `...FmpProviders`).
  - `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts` — paso PEERS entre ingesta (l.165) y CALCULATION (l.167) + degradación.
  - `backend/src/@app/gap-finder/ingestion/...` o la nueva service — invocación de curación (ver design.md D8 para el punto exacto).
  - Seeder del BC — sembrar `gapFinder.ai.monthlyBudgetUsd` vía `TOOLS_KEY_VALUE_SEEDER`.
- **Esquema (YAML + regen)**: `cliter/gap-finder/peer-group.aurora.yaml` — nuevo campo `curationReason` (varchar, nullable) ⇒ `catalyst generate` del módulo peer-group ⇒ reconciliar `.origin` (auditar cada uno; el `.origin` del seed puede ser destructivo — memoria `catalyst generate gotchas`).
- **Dependencias nuevas**: `@anthropic-ai/sdk`, `openai`, `zod`. **Instalación desde el PRIMARY checkout** (el `node_modules` del worktree es un symlink; ver tasks.md tarea de coordinación del orchestrator).
- **Secretos/env**: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `AI_MONTHLY_BUDGET_USD` (SOPS + `.env` local; patrón inerte).
- **Sin nuevos advisory locks** (no hay cron nuevo). Lista de locks reservados sin cambios.
- **Tier**: Complex. Gates: **TDD activo**; `/security-review` (superficie tocada) + `judgment-day` (doble review) en fresh context antes de commit/PR; `/business-rules:promote` post-archive (029/030).
