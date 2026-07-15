# Design — Gap Finder AI Layer (LlmProvider + budget middleware + peer-curation pilot)

## Context and goal

Construir la **capa IA reutilizable** del Valuation Gap Finder (puerto `LlmProvider` NORMATIVO del PRD §4.6, adaptadores Anthropic/OpenAI, middleware de presupuesto obligatorio) y estrenarla con **un consumidor piloto real** (curación de peers) cableado en el paso PEERS del pipeline. El PRD fija la firma del puerto pero **deja abiertos** los tipos request/response, la lista de tareas críticas, el almacén de prompts, y la resolución de coste — este documento los decide con justificación. Decisiones cerradas por el usuario (dos changes, piloto = curación, SDK oficiales + zod, presupuesto en key-value): no se reabren.

### Fuentes verificadas (código real, no supuestos)

- **Puertos de fuentes** — `backend/src/@app/gap-finder/sources/infrastructure/ports/`: cada puerto co-loca `export const GAP_FINDER_<X>_PROVIDER = Symbol('GAP_FINDER_<X>_PROVIDER')` + interfaz que extiende `SourceAdapter`. Errores tipados en `sources/domain/errors/` extienden `Error` con `sourceId` (`SourceNotFoundError`/`SourceDownError`/`SourceRateLimitedError`).
- **Registro multi-proveedor** — `FmpProviders`/`FredProviders` (`.../adapters/{fmp,fred}/*.providers.ts`) son `Provider[]` con bindings `{ provide: TOKEN, useExisting: Adapter }`, spreads en `gap-finder.module.ts:215-216` (bloque MANUALLY-MAINTAINED). **No hay** mecanismo DI de primary+fallback: cada token resuelve a un adaptador. `ai_task_config.fallback` es data, aún sin consumidor.
- **Flujo de peers** — `ingestion.service.ts`: `ingestTicker` (l.116) → `resolvePeerList` (l.139) llama `peersProvider.getPeers` (l.380) → `persistPeerLink` (l.398-429) llama `createPeerGroupHandler.main({ id, companyId, peerCompanyId, source, isActive: true }, handlerMeta)` (l.419).
- **Pipeline** — `launch-study.handler.ts`: `runPipeline` (l.147-207); ingesta única en l.165; transición a CALCULATION en l.167. **Nada corre entre ambas hoy.** `GapFinderStudyRunCurrentStepEnum` (de `@api/graphql`) YA incluye `PEERS` (miembro sin usar) → no hace falta cambio de enum.
- **Agregados IA** — `ai_usage`: `costUsd` decimal[12,6] nullable, `task` varchar(64) index NO-FK, `studyRunId` id nullable FK→`GapFinderStudyRun`, `promptVersion` varchar(64), `calledAt`/`provider`/`model` NN, tokens int unsigned nullable; `excludedOperations` bloquea update/upsert (append-only por convención; `updateById` sigue como vestigio CLI). `ai_task_config`: `task` varchar UNIQUE, `provider`/`model` NN, `params`/`fallback` jsonb. `ai_price`: unique(provider,model,validFrom), `*PerMtok` decimal[12,4].
- **peer-group** — `GapFinderPeerGroup`: `companyId`, `peerCompanyId`, `source` enum (`FMP_STOCK_PEERS|MANUAL|AI_RESEARCH`, default MANUAL), `isActive` bool default true. **NO existe** ningún campo para el motivo de descarte del LLM.
- **Lectura de key inerte** — `fmp-http.client.ts:43`: `configService.get<string>('FMP_API_KEY', '') || undefined`; boot nunca rompe, la llamada lanza `SourceDownError` tipado si falta.
- **Persistencia generada desde application code** — patrón: inyectar `Create<X>Handler` y llamar `.main(fields, handlerMeta)` (`createPeerGroupHandler`, `createIngestionQuarantineHandler`).
- **`@config/gap-finder` NO existe**; `@config/` tiene bullmq/drizzle/mailer/storage-account.

---

## Decision 1 — Tipos `LlmRequest` / `LlmResponse` (el puerto NORMATIVO en dos niveles)

El PRD fija `LlmProvider` pero no los tipos que atraviesan `complete`/`completeJson`. Tensión de diseño: ¿la petición es **orientada a tarea** (el caller dice «ejecuta la tarea peer-curation con este contenido», sin saber proveedor/modelo) o **orientada a modelo** (lleva el modelo ya resuelto)? El caller NO debe conocer proveedor/modelo (viven en `ai_task_config`, editable sin redeploy). Solución: **dos niveles**.

### Nivel público (lo que el piloto inyecta) — el puerto NORMATIVO del PRD

Token `GAP_FINDER_LLM_PROVIDER`. La ÚNICA implementación cableada es el middleware (`BudgetedLlmProviderService`, D4). `LlmRequest` es **orientado a tarea**:

```ts
export interface LlmMessage { role: 'user' | 'assistant'; content: string; }

export interface LlmRequest {
  task: string;              // clave de ai_task_config → resuelve provider/model/params/fallback + criticidad
  system?: string;           // system prompt neutral de proveedor
  messages: LlmMessage[];    // contenido de la conversación (v1: un único user message)
  promptVersion: string;     // constante del módulo de prompts → persistida en ai_usage.promptVersion
  studyRunId?: string;       // enlaza el consumo al run (ai_usage.studyRunId); ausente en llamadas fuera de pipeline
  maxOutputTokens?: number;
  temperature?: number;
}

export interface LlmUsage { inputTokens: number; outputTokens: number; cachedTokens?: number; }

export interface LlmResponse {
  text: string;
  usage: LlmUsage;
  providerId: string;        // proveedor REALMENTE usado (tras resolución/fallback)
  model: string;             // modelo REALMENTE usado
  costUsd: number | null;    // resuelto por el middleware; null honesto si no hay ai_price
  stopReason?: string;
}

export interface LlmJsonResponse<T> extends LlmResponse { data: T; }  // data = JSON parseado y validado por el schema zod
```

`LlmProvider` (PRD literal): `readonly id: string; readonly capabilities { jsonMode; webSearch; promptCache; batch }; complete(req): Promise<LlmResponse>; completeJson<T>(req, schema: ZodSchema<T>): Promise<LlmJsonResponse<T>>`.

### Nivel interno (transport SDK) — no lo inyecta ningún caller

Puerto `LlmTransport` (token `Symbol`), implementado por `AnthropicLlmTransport` y `OpenAiLlmTransport`. Recibe una petición **ya resuelta** (modelo elegido, sin `task`):

```ts
export interface ResolvedLlmRequest {
  model: string; system?: string; messages: LlmMessage[];
  maxOutputTokens?: number; temperature?: number; jsonMode: boolean;
}
export interface LlmTransport {
  readonly providerId: string;                       // 'anthropic' | 'openai'
  readonly capabilities: LlmCapabilities;
  invoke(req: ResolvedLlmRequest): Promise<{ text: string; usage: LlmUsage; model: string; stopReason?: string }>;
}
```

**Por qué dos niveles.** (1) Los callers dependen SOLO del puerto NORMATIVO orientado a tarea → desacople total de proveedor/modelo. (2) Los transports son puros envoltorios de SDK, no leen `ai_task_config` ni presupuesto → una sola responsabilidad. (3) El middleware es el único punto donde vive la contabilidad → imposible llamar al LLM sin registrar (BR-029). **Alternativa descartada**: un único nivel con `task` en el puerto obligaría a cada transport a re-resolver config → acopla el SDK a la BD.

**El JSON de `completeJson`.** El middleware pide al transport con `jsonMode: true`, recibe `text`, lo **valida con el `ZodSchema<T>`** (parse → si falla, `LlmInvalidJsonError`), y devuelve `data: T`. La validación zod es la razón de la dependencia (D contradicción zod, abajo) y vive SOLO aquí.

---

## Decision 2 — Layout de la submódulo `ai/` y aislamiento de SDK

`ai/` vive DENTRO del BC (hermano de `sources/`), NO bajo `sources/`. Razón: el PRD lista `ai` como módulo NestJS propio (§4.1) y los agregados son `gap-finder/ai-*`; conceptualmente es una capa, no una fuente de datos. Es intra-BC (implementa/consume el dominio del propio gap-finder) → HR-BRIDGES-001 verde por construcción.

```
backend/src/@app/gap-finder/ai/
├── domain/
│   ├── ports/                          # LlmProvider + GAP_FINDER_LLM_PROVIDER; LlmTransport + token; tipos D1
│   ├── errors/                         # LlmDownError, LlmRateLimitedError, LlmInvalidJsonError, BudgetExceededError
│   ├── prompts/peer-curation.prompt.ts # constante del prompt + PEER_CURATION_PROMPT_VERSION (D6)
│   └── criticality/critical-tasks.ts   # catálogo de criticidad en código (D4)
├── application/
│   ├── budgeted-llm-provider.service.ts # el middleware (implementa LlmProvider) — D4
│   ├── resolve-task-config.service.ts   # ai_task_config → {provider,model,params,fallback} — D4
│   ├── budget-check.service.ts          # SUM(costUsd) mes-a-fecha vs key-value — D5
│   ├── cost-calculator.service.ts       # ai_price + roundToScale[12,6] — D6
│   └── peer-curation.service.ts         # consumidor piloto — D8
└── infrastructure/adapters/
    ├── anthropic/                       # AnthropicLlmTransport (importa @anthropic-ai/sdk) + anthropic.providers.ts
    └── openai/                          # OpenAiLlmTransport (importa openai) + openai.providers.ts
```

**Aislamiento de SDK (invariante).** Los barrels core de `ai/` (`ai/index.ts`, `ai/domain/index.ts`) **NUNCA** re-exportan `anthropic/` ni `openai/`. Cada SDK está confinado a su submódulo, importado solo por su transport y su spec. Test de regresión (calque `storage-account-azure-sdk-isolation.spec.ts`): `jest.mock('@anthropic-ai/sdk', () => { throw ... })` + `jest.mock('openai', ...)`, y asertar que `require('@app/gap-finder/ai')` (barrel core) NO lanza. **Ojo**: el MÓDULO (`gap-finder.module.ts`) SÍ importa ambos transports (ambos cableados, como FMP) — el invariante es sobre los **barrels core**, no sobre el módulo. Verificar que el test FALLA re-añadiendo un re-export ofensor antes de confiar en él.

---

## Decision 3 — Registro multi-proveedor (ambos vivos, selección por tarea)

Decisión del usuario: **ambos proveedores registrados simultáneamente**, seleccionados por tarea desde `ai_task_config` — el patrón `useExisting` de FMP/FRED, **NO** el punto de composición mono-proveedor de `@config` (ese elige UN proveedor por proyecto editando un fichero; aquí los dos deben estar vivos a la vez).

```ts
// ai/infrastructure/adapters/anthropic/anthropic.providers.ts
export const AnthropicProviders: Provider[] = [
  AnthropicLlmTransport,
  { provide: GAP_FINDER_LLM_TRANSPORT, useExisting: AnthropicLlmTransport, multi: true },
];
// openai.providers.ts idem con OpenAiLlmTransport
```

El middleware inyecta `@Inject(GAP_FINDER_LLM_TRANSPORT) transports: LlmTransport[]` (multi-provider token) y construye un `Map<string, LlmTransport>` por `transport.providerId`. Resolver por tarea: `ai_task_config.provider` → `map.get(provider)`. Ambos `*Providers` se spreadean en el bloque MANUALLY-MAINTAINED de `gap-finder.module.ts` (calque `...FmpProviders`).

**Fallback (`ai_task_config.fallback` jsonb `{provider,model,params?}`).** v1 lo consume: si el transport primario lanza `LlmDownError`/`LlmRateLimitedError` Y existe `fallback`, el middleware reintenta UNA vez con el proveedor/modelo de fallback. Sin `fallback` o si el fallback también cae ⇒ propaga el error tipado (que el piloto degrada, D8). **Alternativa descartada**: ignorar `fallback` en v1 — pero la columna existe y el PRD (FR-27) exige el mapa `tarea→{provider,model,params}` con degradación; consumirla es barato y honesto.

**Degradación por capacidad (FR-27).** Si `ai_task_config` selecciona un proveedor cuyo `capabilities.jsonMode` es `false` y la tarea usa `completeJson`, el middleware lanza `LlmDownError` con mensaje claro (v1 no tiene proveedor sin jsonMode, así que es defensivo). webSearch/promptCache/batch: modeladas, sin uso en v1.

---

## Decision 4 — Middleware de uso obligatorio (`BudgetedLlmProviderService`)

Es el `LlmProvider` que inyectan los consumidores (bind `GAP_FINDER_LLM_PROVIDER → BudgetedLlmProviderService`). Flujo de `completeJson<T>(req, schema)` (y análogo `complete`):

1. **Resolver tarea** (`resolve-task-config.service.ts`): `ai_task_config` where `task = req.task` (unique). Sin fila ⇒ `LlmDownError('no config for task <t>')`. Devuelve `{provider, model, params, fallback}`.
2. **Criticidad** (`critical-tasks.ts`): `isCritical = CRITICAL_TASKS.has(req.task)`. Ver «Mecanismo de criticidad» abajo.
3. **Budget check** (`budget-check.service.ts`, D5) — SOLO si `!isCritical`: si mes-a-fecha ≥ presupuesto ⇒ `BudgetExceededError` **antes de ejecutar** (no se llama al LLM, no se escribe `ai_usage` — no se consumió nada; se loguea el bloqueo). Tareas críticas saltan el cap pero siguen (paso 4-6).
4. **Despachar** al transport (`map.get(provider).invoke(resolvedReq)`), con fallback (D3). `jsonMode: true` para `completeJson`.
5. **Validar JSON** con el `ZodSchema<T>`: parse OK ⇒ `data`; fallo ⇒ `LlmInvalidJsonError` (tras registrar el consumo del paso 6, porque los tokens SÍ se gastaron).
6. **Calcular coste + persistir `ai_usage`** (D6, BR-029): SIEMPRE tras una respuesta con `usage` (crítica o no). `createAiUsageHandler.main({ id: uuid(), calledAt: now, provider, model, task, inputTokens, outputTokens, cachedTokens, costUsd, studyRunId, promptVersion }, handlerMeta)`.
7. Devolver `LlmJsonResponse<T>`.

**Regla de oro (BR-029)**: una respuesta con `usage` SIEMPRE registra `ai_usage`, incluso si luego el JSON es inválido. Una llamada que **nunca alcanzó** al proveedor (config ausente, budget bloqueado, transport caído sin fallback) **no** registra fila (no se consumió) — solo se loguea. Esto mantiene `ai_usage` como log veraz de consumo real.

### Mecanismo de criticidad (open question del PRD, decidido)

El PRD (§4.6) dice «hard cap ⇒ `BudgetExceeded` en tareas **no críticas**» pero **no define** qué tareas son críticas ni el mecanismo. Decisión: **catálogo en código** (`ai/domain/criticality/critical-tasks.ts`, `export const CRITICAL_TASKS = new Set<string>([])`), **default no-crítica** para toda tarea no listada. v1: la ÚNICA tarea (peer-curation) es **no crítica** — un estudio procede con peers sin curar = degradación, no fracaso. `CRITICAL_TASKS` arranca vacío.

**Por qué en código y no en `ai_task_config` (params o columna)**: la criticidad decide si el hard cap **mata** la tarea; es política de seguridad de gasto. Un flag en la BD editable por UI podría marcarse «crítica» por error y **saltar el cap** → gasto no controlado, sin diff ni review. En código, cambiar la criticidad pasa por PR (gate de review). Cuando el operador necesite control runtime de criticidad (varias tareas, ajuste frecuente), se promueve a columna con migración — diferido, YAGNI para una tarea.

---

## Decision 5 — Presupuesto: almacén, check, cap

**Almacén.** Key-value `gapFinder.ai.monthlyBudgetUsd` (tipo `NUMBER`), sembrada al boot vía `TOOLS_KEY_VALUE_SEEDER.seedAll([...], { conflictTarget:['id'], conflictUpdateFields:['key','type','description'] })` — `value: null`, `description` explicativa (calque V8 system-health; el seeder NUNCA pisa `value` para preservar lo que fije el operador). El env `AI_MONTHLY_BUDGET_USD` NO se siembra como value: es el **default de fallback en el check**.

**Check** (`budget-check.service.ts`): `budget = await keyValueConfig.getKeyValue('gapFinder.ai.monthlyBudgetUsd')`; si `null`/ausente ⇒ `budget = Number(configService.get('AI_MONTHLY_BUDGET_USD', ''))` (env como default hasta que el operador fije la key). Si tampoco hay env válido ⇒ **sin presupuesto configurado**: v1 decide **NO bloquear** (fail-open) pero **loguea warn** (un cap mal configurado no debe romper estudios silenciosamente; el operador ve el warn). Mes-a-fecha: `SUM(costUsd)` sobre `ai_usage` where `calledAt` dentro del mes UTC actual AND `deletedAt IS NULL`. Comparación: `mtd >= budget ⇒ excede`.

**Cap** = hard cap solo (FR-29 hard cap). El **umbral** (FR-29 umbral de alerta) NO se acciona en v1 (sin Telegram — fuera de alcance); el mes-a-fecha queda calculable para que V7 lo muestre. **Alternativa descartada**: segunda key `monthlyThresholdUsd` + lógica de alerta — prematuro sin canal de notificación.

**Justificación key-value sobre env-only**: el PRD (§4.6) exige presupuesto «editable sin redeploy». Env-only obligaría a redeploy para cambiar el cap. El fallback a env cubre el arranque antes de que el operador toque la key.

---

## Decision 6 — Resolución de coste + redondeo, y versionado de prompts

**Coste** (`cost-calculator.service.ts`): resolver la fila `ai_price` where `provider=X AND model=Y AND validFrom <= calledAt` ORDER BY `validFrom DESC` LIMIT 1 (la tarifa vigente en la fecha de la llamada). `costUsd = inputTokens/1e6*inputPerMtok + outputTokens/1e6*outputPerMtok + (cachedTokens ?? 0)/1e6*(cachedPerMtok ?? 0)`. **Redondear a escala [12,6] ANTES de persistir** (`roundToScale(value, 6)` — memoria `FieldSchema decimal sin redondeo`: un float como `100/3` peta «exceeds precision»). **Sin fila `ai_price` ⇒ `costUsd = null`** (sin-dato honesto), NUNCA un 0 fabricado (BR-029). Un `costUsd` null hace que el mes-a-fecha ignore esa llamada (no cuenta al presupuesto) — se acepta como limitación honesta de v1 (mejor no contar que fabricar).

**Prompts (v1)**: constantes en código, un módulo por tarea (`ai/domain/prompts/peer-curation.prompt.ts`) exportando el template + `PEER_CURATION_PROMPT_VERSION` (p.ej. `'peer-curation@2026-07-15'`). El caller lo pasa en `req.promptVersion` → persiste en `ai_usage.promptVersion`. **Registro completo de prompts** (dir `contracts/prompts/`, prompts en BD, diffs) fuera de alcance. Justificación: una tarea, un prompt; un registro sería infraestructura sin segundo consumidor (YAGNI, HR-MODES-001).

---

## Decision 7 — FR-30 (`prompt_version`+`model_id`+`provider` por informe): convención v1

El piloto **no escribe informes** (`study.full_report`). FR-30 pide esos tres campos «persistidos en cada informe». Convención v1: el **join por `ai_usage.studyRunId`** — dado un `study_run`, sus filas `ai_usage` llevan `provider`/`model`/`promptVersion` de cada llamada del pipeline. Es trazabilidad honesta sin tocar el esquema de `study`. **Columnas dedicadas en `study`** (`prompt_version`/`model_id`/`provider`) se **difieren** a la tarea narrativa (cuando exista un informe generado por IA que las necesite en su propia fila). **Alternativa descartada**: añadir las columnas ahora — serían campos vacíos hasta que exista la tarea narrativa (contra «nada fabricado»).

---

## Decision 8 — Piloto: curación de peers, ubicación y degradación

### Contrato

`ai/application/peer-curation.service.ts` expone `curate(assetId, candidatePeers, studyRunId, handlerMeta): Promise<void>`. Construye un prompt corto (target + candidatos con contexto mínimo) y llama `llm.completeJson(req, schema)` con:

```ts
const PeerCurationSchema = z.array(z.object({
  ticker: z.string(),
  keep: z.boolean(),
  reason: z.string().min(1),   // razón SIEMPRE presente → curationReason no-null marca «curado»
}));
```

Por cada resultado: (a) si `ticker` **no** está en el conjunto candidato ⇒ **ignorar** (nunca inventa peers, BR-030); (b) si `keep === false` ⇒ actualizar el `peer_group` correspondiente a `isActive=false` + `curationReason=reason`; (c) si `keep === true` ⇒ `curationReason=reason` (comentario), `isActive` sin cambio. La actualización usa el handler generado de update de `peer-group` (`.main({ id, isActive, curationReason }, handlerMeta)`).

### Ubicación en el pipeline

En `runPipeline` (`launch-study.handler.ts`), **entre la ingesta (l.165) y CALCULATION (l.167)**:

1. `await ingestionService.ingestTicker(...)` (l.165) — resuelve y persiste `peer_group` (candidatos ya resueltos).
2. **NUEVO**: `updateStudyRunByIdHandler.main({ id: runId, currentStep: PEERS })` → cargar los `peer_group` activos de la company → `peerCurationService.curate(...)`.
3. `currentStep: CALCULATION` (l.167) …

El `PEERS` del enum ya existe → sin cambio de enum. Esto hace PEERS un paso **con trabajo real** (BR-018 cláusula de escape).

### Degradación (BR-016/017/018-consistente, BR-030)

LLM caído (`LlmDownError`/`LlmRateLimitedError` tras fallback) / `BudgetExceededError` / `LlmInvalidJsonError` en la curación ⇒ **degradación, NO fallo de pipeline**: se captura dentro del paso PEERS, se loguea `logger.warn({ studyRunId, ticker, reason })`, los peers quedan **sin curar** (todos `isActive` como los dejó la ingesta, `curationReason` null), y el pipeline **continúa a CALCULATION**. El estudio procede con peers sin curar = degradación, no fracaso (criticidad no-crítica, D4).

**Marcador de degradación (dónde).** v1: (a) el `logger.warn` estructurado; (b) el marcador **observable e implícito** — la ausencia de `curationReason` en los `peer_group` del estudio indica que la curación no corrió (o el LLM no comentó). NO se añade un flag de curación en `study`/`study_run` (YAGNI: V7, que lo mostraría, es change B; añadir el flag ahora es campo vacío especulativo). Cuando V7 necesite un marcador explícito, se añade en su change. Se documenta esta limitación honesta.

---

## Decision 9 — Almacén del motivo del LLM: campo `curationReason` en `peer-group`

El contrato `{ticker, keep, reason}` mapea: `keep` → `isActive` (campo existente), pero **`reason` no tiene dónde ir** — `peer-group` no tiene campo de texto. El doc n8n exige conservar la razón de Claude. Opciones:

- **(A, ELEGIDA)** Añadir `curationReason` (varchar, nullable) a `peer-group.aurora.yaml` + `catalyst generate`. La razón vive CON el peer que explica; queryable; la surfacea V7. Coste: cambio de esquema + regen + reconciliación `.origin`.
- **(B) Guardar la razón en `ai_usage`**: descartado — `ai_usage` es contabilidad (tokens/coste), no contenido de dominio; mezclaría responsabilidades y no se asocia al peer concreto.
- **(C) Solo en logs**: descartado — efímero, se pierde; el doc n8n quiere conservarla.

**No se reutiliza `source`** (es proveniencia: de dónde vino el peer, no el resultado de curación; `AI_RESEARCH` es para peers que la IA *propone*, y aquí la IA **nunca propone**, solo poda). No se reutiliza para el motivo. El `source` de los candidatos existentes (`FMP_STOCK_PEERS`/`MANUAL`) no cambia.

**Regen (memoria `catalyst generate gotchas`)**: `catalyst generate` del módulo peer-group; auditar CADA `.origin` (el `.origin` del seed puede ser destructivo — colapsar permisos); regen sin `--force` es no-op silencioso. Tarea explícita en tasks.md. Campo único (`curationReason`) — no se añade `curatedAt` (la razón siempre presente ya marca el curado; distinguir «keep sin comentario» vs «no curado» es necesidad de V7, diferida).

**Nota schema (catalyst-schema)**: `curationReason` varchar con `maxLength` (p.ej. 500), nullable, descripción que explica el PORQUÉ (motivo textual del LLM al descartar/comentar un candidato en la curación de peers). Verificar longitud de índice N/A (no se indexa).

---

## Decision 10 — Estrategia de test (NUNCA LLM en vivo en CI)

- **Fake `LlmProvider`** (`ai/domain/ports` o test util): implementa el puerto devolviendo JSON prefijado. Unit-testea `peer-curation.service` (ignora ticker fuera de set, mapea keep→isActive, persiste curationReason, degrada al lanzar el fake).
- **Middleware** (`budgeted-llm-provider.service.spec`): con transports fake (DI `useValue`), asertar el flujo D4 — resuelve config, budget check (bloquea no-crítica, deja pasar crítica), persiste `ai_usage`, valida JSON, fallback en `LlmDownError`. Budget/cost/resolve como specs puros.
- **Transports SDK** (`anthropic-llm.transport.spec` / `openai-llm.transport.spec`): mockear el **cliente SDK** vía DI `useValue` (calque `fmp.adapter.spec`: `{ provide: SdkClient, useValue: { messages: { create: jest.fn() } } }`), fixtures de respuesta; mapear usage/errores tipados. **Cero red**.
- **Aislamiento SDK** (`ai-sdk-isolation.spec`): `jest.mock` de ambos SDK a throw; asertar barrels core no lanzan (D2).
- **e2e** (`backend/test/acceptance/gap-finder/ai-peer-curation.e2e-spec.ts`): pipeline con `GAP_FINDER_LLM_PROVIDER` bindeado a un fake en el TestingModule → asertar `peer_group.curationReason` escrito + `isActive=false` en descartes + camino de degradación (fake lanza) deja peers sin curar y el pipeline llega a DONE. Ubicación `test/acceptance/gap-finder/` (memoria e2e location).

**Jest + @Auth/ESM (memoria `reference_jest_auth_esm_limitation`)**: si el `require` del módulo completo peta por `jwks-rsa` ESM, caer a testear services en aislamiento + el test de aislamiento de SDK (cubren la misma propiedad sin cargar el grafo completo).

---

## Contradicción zod (decidida)

El PRD manda `ZodSchema<T>` en la firma del puerto, pero zod está **ausente** del backend (ingesta valida con reglas a mano). Añadir zod está **cerrado** (decisión del usuario). Uso **acotado a la frontera JSON del LLM** (`completeJson` + los schemas de tarea en `ai/`): NO se refactoriza la validación de ingesta a zod. Justificación: la firma del puerto es normativa; el schema es el contrato de salida del LLM (validación runtime real, no un cast — HR-ACL-001). Fuera de `ai/`, zod no aparece.

## Alternatives considered (resumen)

- **Punto de composición `@config/gap-finder` mono-proveedor**: descartado — elige UN proveedor por proyecto; aquí ambos deben estar vivos y seleccionarse por tarea. Se usa el registro multi-proveedor del módulo (FMP/FRED).
- **Criticidad en `ai_task_config.params` o columna**: descartado a favor de catálogo en código (D4) — la criticidad decide si el hard cap MATA la tarea; es política de seguridad que no debe ser flipable sin diff/review (una tarea marcada crítica por error salta el cap = gasto). En código pasa por PR. Una columna se promueve si el operador necesita control runtime (con migración), diferido.
- **Un solo nivel de request (task en el puerto)**: descartado (D1) — acopla el SDK a la BD.
