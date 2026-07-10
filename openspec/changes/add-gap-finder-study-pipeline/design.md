# Design: add-gap-finder-study-pipeline

## Context

Primer cambio mixto backend+frontend del programa Valuation Gap Finder. El contrato normativo del pipeline es `gap-finder/pipeline-estudio-n8n.md` (webhook + workflow nodo a nodo). Las piezas que el orquestador encadena ya existen y están testeadas:

- `IngestionService.ingestTicker({ticker, force?, peerOverrides?})` → target + peers + FX en una llamada síncrona (`@app/gap-finder/ingestion/application/ingestion.service.ts`). Internamente resuelve la lista de peers (source `stock-peers` + overrides) y la siembra en `peer_group`.
- `ComputeStudyHandler.main({ticker, force?})` en modo live → ensambla, calcula y PERSISTE un `study` nuevo (`@app/gap-finder/engine/application/compute-study.handler.ts`), devolviendo `{studyId, ...}`. Implementa BR-GAPFINDER-004 (siempre crea).
- `study_run` (aggregate scaffold): campos `ticker, origin(enum), note, status(QUEUED|RUNNING|DONE|FAILED), currentStep(INGESTION|PEERS|CALCULATION|SENTIMENT|AI_ANALYSIS|PERSISTENCE), studyId(FK nullable), error, startedAt, finishedAt`. Handlers CRUD generados (`@app/gap-finder/study-run/application/*`). Hoy NADA lo escribe.
- Ports de fuentes en `sources/infrastructure/ports/`: `ProfileProvider.getProfile(assetId)` (perfil FMP) y `PeersProvider.getPeers(assetId)` (`stock-peers`, devuelve `AssetId[]`).

Precedentes de flujo de protocolo en el mismo BC: `engine/compute` (REST fino → composite handler, `@Auth('gapFinder.engine.create')`) y `backtest/run` (runner con ciclo QUEUED→RUNNING→DONE/FAILED sobre `backtest_run`, INLINE-bloqueante). El registro es siempre barrel-and-spread en el `gap-finder.module.ts` generado (bloque MANUALLY MAINTAINED). Los permisos se siembran en `gap-finder.seed.ts` con `roleIds: []` (asignación rol↔permiso es manual vía panel IAM).

Frontend: el workbench (`frontend/src/app/domains/admin/apps/gap-finder/workbench/`) ya tiene V9/V3/V4. Convenciones establecidas: `WorkbenchPageHeader` + `listContainerClass('standalone')`; `WorkbenchPageShell` SOLO para vistas con estados de datos (list/detail) — las pantallas de formulario NO lo usan; `useGraphql*` (catalyst-data-layer); rutas en `workbench.routes.ts`, nav hand-authored en `workbench.navigation.ts`.

## Goals / Non-Goals

**Goals:**

- Lanzar un estudio como UNA operación observable: una llamada devuelve `runId` de inmediato y el pipeline avanza en background con `currentStep` consultable por polling.
- Gate de arranque a prueba de gasto: ticker inexistente → 422 sin run; estudio reciente < 30d sin `force` → responde el existente sin encolar (FR-15).
- Progreso REAL en la UI (polling del `study_run`), no simulación por temporizador.
- Honestidad de capacidad: los pasos sin capa (SENTIMENT, AI_ANALYSIS) se muestran como "capacidad futura", nunca fingen trabajo (FR-18, misma disciplina que el resto del BC).
- Contrato-forward: la forma de la respuesta y de los pasos sigue `pipeline-estudio-n8n.md`, para que n8n (Fase 5) enchufe sin retrofit del frontend.

**Non-Goals:**

- V1 triaje (cambio siguiente).
- Infra n8n y su webhook REST (Fase 5). El composite handler es transport-agnostic; el trigger n8n será un controller REST añadido por barrel-and-spread.
- Ejecución real de SENTIMENT y AI_ANALYSIS (no existen las capas).
- Persistencia/enforcement del `idempotencyKey` (v1 no añade columna — D6).
- Colas/workers externos (ADR-007: `study_run` + polling, en proceso).
- Janitor de runs `RUNNING` huérfanos tras crash (follow-up — D5).

## Decisions

### D1 — Orquestador backend-native que implementa el contrato n8n (enmienda a ADR-010)

El pipeline vive en `@app/gap-finder/pipeline/` como flujo de protocolo hand-written (HR-FLOWS-001), NO en n8n:

```
@app/gap-finder/pipeline/
├── domain/
│   └── pipeline.types.ts          # input canónico transport-agnostic (LaunchStudyRequest)
│                                   # + tipos de respuesta (LaunchStudyResponse, ExistingRecentStudy,
│                                   #   ValidateTickerResult, PeersPreviewResult)
├── application/
│   └── launch-study.handler.ts     # composite: gate de arranque + disparo background + validate + peers-preview
└── index.ts                        # BARREL: GapFinderPipelineServices/Handlers

@api/gap-finder/pipeline/
├── resolvers/                      # gap-finder-launch-study.resolver.ts, ...-validate-ticker.resolver.ts,
│                                   #   ...-peers-preview.resolver.ts (finos: parsean y llaman al composite)
├── graphql/                        # gap-finder-pipeline.graphql (inputs/outputs → regeneran @api/graphql)
└── index.ts                        # BARREL: GapFinderPipelineApiResolvers
```

`gap-finder.module.ts` (generado) importa los barrels y esparce `...GapFinderPipelineApiResolvers` en `providers`/`resolvers` y `...GapFinderPipelineServices`/`...GapFinderPipelineHandlers` en `providers`, en el bloque MANUALLY MAINTAINED (igual que engine/backtest). NO hay `pipeline.module.ts`.

**Enmienda a ADR-010**: ADR-010 preveía n8n como orquestador. Se adopta la Opción C (orquestador backend que IMPLEMENTA el contrato n8n) porque la lógica de encadenado debe ser código versionado y testeable — el propio contrato §6 ya saca el motor de los nodos Code de n8n por esta razón. n8n pasa de "orquestador" a "disparador/transporte" (Fase 5). No se deroga ADR-010; se registra la enmienda aquí y en el proposal.

Referencias HR: HR-FLOWS-001 (estructura del flujo + dispatch en el composite), HR-MODULES-001 (sin shadow module), HR-CODEGEN-001 (edición del módulo/seed generados).

### D2 — Transporte GraphQL (consumo del frontend); REST/webhook = Fase 5

El CONSUMIDOR de V2 es el frontend Angular (Apollo/`useGraphql`). Un endpoint REST obligaría a `HttpClient` fuera del patrón de datos. Por eso el flujo se expone sobre **GraphQL**:

- `mutation gapFinderLaunchStudy(payload: GapFinderLaunchStudyInput!)` → `GapFinderLaunchStudyResponse` — `@Auth('gapFinder.pipeline.create')`.
- `query gapFinderValidateTicker(ticker: String!)` → `GapFinderValidateTickerResult` — `@Auth('gapFinder.pipeline.access')`.
- `query gapFinderPeersPreview(ticker: String!)` → `GapFinderPeersPreviewResult` — `@Auth('gapFinder.pipeline.access')`.

El polling del progreso reutiliza la superficie generada del `study-run` (`gapFinderFindStudyRunById`) — no se añade operación nueva para leer el run.

"Semántica 202" sobre GraphQL: no hay código de estado 202, pero la mutación devuelve INMEDIATAMENTE `{runId, status: 'QUEUED', existingRecentStudy}` sin esperar al pipeline (que corre fire-and-forget). El transporte REST del contrato n8n (`POST /webhook/study`, 202 real) es Fase 5: el mismo composite handler lo respalda por barrel-and-spread, sin duplicar dispatch (HR-FLOWS-001 caso 4).

Input GraphQL = tipo canónico de `@api/graphql` (regenerado de `*.graphql`); el input transport-agnostic canónico vive en `pipeline/domain/pipeline.types.ts` (HR-FLOWS-001 casos 5/6, HR-ACL-001).

### D3 — Modelo de ejecución: gate síncrono + pipeline fire-and-forget en el mismo proceso (ADR-007)

`LaunchStudyHandler.main(request)` hace SÍNCRONO y devuelve la respuesta:

1. `assertValidInput` (patrón `assertValidInput` de engine/ingestion/backtest — la app no tiene ValidationPipe global): `ticker` string no vacío, `origin` en el enum, `force`/`note`/`peerOverrides` bien formados.
2. **Validación live** del ticker: `profileProvider.getProfile(buildAssetId({ticker}))`. Si la fuente no lo reconoce (typed error `SourceNotFoundError`/404) → `UnprocessableEntityException` (422) con `translation`, y NO se crea run. Otros errores de fuente (down/rate-limited) → 503 honesto.
3. **Dedupe FR-15**: resolver el `company` del ticker localmente (handler `get` generado de `company` por el campo ticker/symbol; si no existe company aún → no hay estudio previo → seguir). Si existe, leer su último `study` (`GapFinderGetStudiesHandler` por `companyId`, orden `studyDate desc`, limit 1). Si `studyDate` es de < 30 días naturales **y** `force=false` → devolver `{runId: null, status: 'SKIPPED', existingRecentStudy: {studyId, studyDate, verdict}}` SIN encolar. En cualquier otro caso, `existingRecentStudy` viaja informativo pero el run procede.
4. **Crear el `study_run`** (`GapFinderCreateStudyRunHandler`): `status: 'QUEUED'`, `origin`, `note`, `ticker`, `startedAt: now`, `currentStep: null`, `studyId: null`.
5. **Disparar el background** con `setImmediate(() => this.runPipeline(runId, ticker, force, peerOverrides))` — la promesa NO se await-ea (el `.catch` interno marca FAILED). Devolver `{runId, status: 'QUEUED', existingRecentStudy}` de inmediato.

`runPipeline(runId, ...)` (background, en proceso):

- `update` → `status: 'RUNNING'`, `currentStep: 'INGESTION'`.
- `await ingestionService.ingestTicker({ticker, force, peerOverrides})`.
- `update` → `currentStep: 'CALCULATION'`.
- `await computeStudyHandler.main({ticker, force})` → `studyId`.
- `update` → `currentStep: 'PERSISTENCE'` (checkpoint), luego `update` → `status: 'DONE'`, `studyId`, `currentStep: null`, `finishedAt: now`.
- `catch(error)` → `update` → `status: 'FAILED'`, `error: '<name>: <message>'`, `currentStep: null`, `finishedAt: now`. NO se re-lanza (el fondo no tiene a quién propagar).

**Tradeoff explícito** (documentado, no oculto): a diferencia de `BacktestRunner` (INLINE-bloqueante), este orquestador NO bloquea la respuesta porque el contrato n8n exige 202 + polling. Coste: un crash del proceso a mitad de pipeline deja el run en `RUNNING` sin transición a `FAILED` (ver D5). Se acepta para v1 (un solo analista, un proceso) con el follow-up del janitor anotado.

Referencia: ADR-007 (elección del PRD: `study_run` + polling, sin colas).

### D4 — Mapeo honesto de pasos: 3 pasos reales en backend, 6 pasos visuales en frontend

`ingestTicker` hace target+peers+FX en UNA llamada; `ComputeStudyHandler` hace compute+persist en OTRA. No hay fronteras separables para PEERS, SENTIMENT, AI_ANALYSIS. El orquestador escribe SOLO los `currentStep` que respaldan trabajo real:

| `currentStep` backend | Operación real |
| --- | --- |
| `INGESTION` | `ingestTicker` (fundamentales + peers + FX — cubre la porción de siembra de peers) |
| `CALCULATION` | `ComputeStudyHandler.main` (ensamblado + baremo) |
| `PERSISTENCE` | checkpoint antes del `DONE` (study ya escrito por compute; el run enlaza `studyId`) |

`PEERS`, `SENTIMENT`, `AI_ANALYSIS` NO se escriben nunca (no hay trabajo separable/existente). Esto es fake-progress evitado a conciencia.

El `PipelineStepper` del frontend renderiza los 6 pasos del diseño mapeándolos honestamente sobre este estado (derive puro `deriveStepperState(run)`):

| Paso visual (diseño §V2) | Estado derivado |
| --- | --- |
| 1. Datos fundamentales | done cuando `currentStep` supera `INGESTION` o `status=DONE`; active en `INGESTION` |
| 2. Universo de peers | se satisface junto con INGESTION (la siembra de peers ocurre dentro de esa llamada) |
| 3. Modelo de valoración | active en `CALCULATION`; done al pasar |
| 4. Sentimiento | estado honesto "capacidad futura" (nunca active) — copy explícito, no un check |
| 5. Informe | estado honesto "capacidad futura" (la narrativa IA no se genera en v1) |
| 6. Control de calidad | done en `status=DONE`/`PERSISTENCE`; el `study` persistido es la verificación |

`FAILED` marca el paso en curso como error y detiene el avance. La barra `hlm-progress` agregada refleja pasos-reales-completados / pasos-reales-totales (no cuenta los de capacidad futura como progreso real). Al `DONE` → confirmación verde + botón "Ver informe" → `/gap-finder/workbench/report/:studyId`.

### D5 — Semántica de fallo y crash (follow-up janitor)

- Fallo controlado en cualquier paso → `FAILED` + `error` (D3). Los datos ya ingeridos NO se borran (la ingesta es idempotente por upsert; los vintages son append) — un reintento reaprovecha la caché (contrato §"Manejo de errores").
- Crash del proceso a mitad de run → fila queda en `RUNNING` con `finishedAt: null` para siempre (fire-and-forget no tiene supervisor). **Follow-up (fuera de alcance)**: un cron janitor que barra runs `RUNNING` con `updatedAt` antiguo → `FAILED('timeout/crash')`. Se anota aquí para no fingir que el sistema se auto-repara.

### D6 — `idempotencyKey`: aceptado, NO persistido en v1

El contrato lleva `idempotency_key` (guard de 24h contra reentregas/doble clic), pero la tabla `study_run` NO tiene columna para él y añadirla es un cambio de esquema + regen. Decisión v1: el input ACEPTA `idempotencyKey` (contrato-forward para n8n Fase 5) pero NO se persiste ni se enforce. Justificación de que es seguro: el doble-submit del MISMO ticker en poco tiempo lo absorbe ya el gate FR-15 (dedupe por estudio reciente < 30d), que cubre el gasto caro. El guard de replay por clave a 24h se difiere a Fase 5, que añadiría la columna al integrar n8n. Documentado como simplificación honesta, no como olvido.

### D7 — Peers-preview: op de lectura dedicada que reutiliza `PeersProvider`

El diseño muestra chips de peers "propuestos por el sistema, editables" ANTES de lanzar. La fuente es `PeersProvider.getPeers(assetId)` (`stock-peers`, devuelve `AssetId[]` — solo tickers, sin nombre/exchange). Por eso una op de lectura dedicada `gapFinderPeersPreview(ticker)` → `{peers: [{ticker}]}`, disparada UNA vez cuando el ticker pasa a válido (no en cada tecleo — sería una llamada `stock-peers` por keystroke). El usuario edita: quitar (tachado + tooltip motivo + restaurar) / añadir; el set editado se traduce a `peerOverrides {add, remove}` RELATIVO a la lista fuente al lanzar. La curación con Claude del contrato §5 ocurre server-side en el paso de peers dentro de la ingesta (Fase futura) — el preview es solo el punto de partida editable. Se separa de `validateTicker` (perfil, debounced barato) para no acoplar dos cadencias distintas.

### D8 — Vista V2: formulario + stepper, sin `WorkbenchPageShell`

`features/launch/launch.page.ts`: `listContainerClass('standalone')` + `WorkbenchPageHeader` (icono `lucideRocket`, título/subtítulo por i18n) + grid `minmax(380px,520px) 1fr`. NO usa `WorkbenchPageShell` (patrón de vistas list/detail con estados de datos — establecido en el BC; V2 es una vista formulario). Dos componentes tontos:

- `ui/launch-form/launch-form.component.ts` — inputs: `validity` (idle/checking/valid/invalid + name/exchange/currency), `recentStudy` (`ExistingRecentStudy | null`), `proposedPeers`; outputs: `tickerInput` (string, la página lo debounce-a), `launch` (`{note, peerOverrides, force}`), `cancel`. Renderiza: input ticker, indicador ✓/✗, aviso ámbar de estudio reciente ("Ya existe un estudio de hace N días" + enlace "Ver informe" → `/report/:id` + relanzar con `force`), chips de peers editables, textarea "Nota de origen", botones Lanzar/Cancelar.
- `ui/pipeline-stepper/pipeline-stepper.component.ts` — input: el `study_run` (o el `StepperState` derivado); renderiza los 6 pasos (D4) con estados done/active/pending/future-capability, `hlm-progress` agregada, y al completar confirmación verde + botón "Ver informe".

La lógica de datos (validate debounced, peers-preview, launch mutation, polling) vive en la página vía `useGraphql` fetchers (catalyst-data-layer: "component → composable/fetcher"). Polling: `rxjs timer(0, POLL_INTERVAL_MS).pipe(switchMap(() => findStudyRunById))`, `POLL_INTERVAL_MS = 1500`, se detiene en `DONE`/`FAILED`, con un guard de tiempo máximo (p.ej. 5 min → estado error honesto). El derive `deriveStepperState(run)` es una función pura testeada (mapeo D4).

Icono `lucideRocket` registrado en `workbench-icons.providers.ts`; ítem de nav "Lanzar estudio" en `workbench.navigation.ts` (permiso `gapFinder.pipeline.create`), insertado antes de "Informe" (orden del diseño). Ruta `launch` en `workbench.routes.ts` (sin resolver — vista dirigida por formulario). i18n `gap-finder` es+en: `gap-finder.launch.*`.

### D9 — Permisos

Dos permisos nuevos, sembrados en `gap-finder.seed.ts` (bloque MANUALLY MAINTAINED, `boundedContextId` del BC, `roleIds: []`), espejo del par de engine (`.access`/`.create`):

- `gapFinder.pipeline.access` — reads (validate + peers-preview).
- `gapFinder.pipeline.create` — launch (write) y gate del ítem de nav.

La asignación rol↔permiso es manual vía panel IAM (convención del proyecto; los seeds usan `roleIds: []` a propósito).

### D10 — Estrategia de test y runner

TDD estricto (cambio Complex, todo hand-written salvo el CRUD generado del `study-run`). Runner backend: `cd backend && npx jest --testPathPatterns=gap-finder` (la forma `pnpm --` no funciona con Jest 30, lección del BC). Runner frontend: `pnpm --filter aurora-front test` scopeado al fichero.

- Backend `LaunchStudyHandler`: assembler/handlers/providers mockeados. Cubrir: `assertValidInput` (incluido null-guard); ticker desconocido → 422 sin crear run; dedupe < 30d + `!force` → SKIPPED sin encolar (con pedida vs studyDate en el borde EXACTO de 30 días); `force=true` ignora el dedupe; sin company/sin estudio previo → procede; creación del run en QUEUED; que la respuesta se devuelve ANTES de que el pipeline complete (el disparo es fire-and-forget); transiciones de `currentStep` en orden (INGESTION→CALCULATION→PERSISTENCE); fallo en un paso → FAILED + error, run NO queda RUNNING. **Gotcha (reference `jest_auth_esm_limitation`)**: los resolvers `@Auth`-decorados no se unit-testean con ts-jest (arrastran ESM); se testea el handler directo y se cubren resolver/permiso por code-review + e2e smoke.
- Backend e2e smoke (`backend/test/acceptance/gap-finder/pipeline.e2e-spec.ts`): sin token 401; con token sin permiso 403 (patrón `dPermissions.all`).
- Frontend: `deriveStepperState(run)` puro (mapeo D4 en todos los estados: queued/running-por-paso/done/failed/future-capability); lógica de polling (para en DONE/FAILED, no cuelga el loading — usar `finalize`, reference `rxjs_finalize_for_loading`); validación del formulario (habilitar Lanzar solo con ticker válido). Cero tests tautológicos: cada test debe fallar si se rompe la lógica que cubre.

## Risks / Trade-offs

- **Fire-and-forget sin supervisor** (D3/D5): crash deja runs `RUNNING` colgados. Mitigación v1: aceptado (single-user, un proceso) + follow-up janitor anotado. No se introduce cola para no violar ADR-007.
- **Dedupe solo por 30 días** (sin earnings): puede bloquear un relanzamiento legítimo tras earnings recientes. Mitigación: `force=true` desde la UI (aviso ámbar + "relanzar") siempre permite forzar. La condición earnings se documenta pendiente de fuente.
- **`idempotencyKey` no enforce** (D6): un relaunch con `force=true` doble-clic gastaría dos veces. Riesgo bajo (force es acción explícita), aceptado y documentado.
- **Pasos de capacidad futura visibles** (D4): mostrar Sentimiento/Informe sin ejecutarlos podría confundir. Mitigación: estado y copy honestos ("capacidad futura"), nunca spinner/check — misma disciplina FR-18 del BC.
