# add-gap-finder-system-health

## Why

El Valuation Gap Finder ya cubre el ciclo completo del analista (triaje → estudio → informe →
evolución → decisión/watchlist → post-mortem → backtesting) y corre tres piezas de fondo (la
vigilancia diaria de V5, el shadow-review semanal de V6, y el pipeline de estudio fire-and-forget
de V2). Pero **nadie puede ver si esas piezas están vivas**: las fuentes externas (FMP, FRED)
nacen con `health: UNKNOWN` y NUNCA se miden — el ejecutor de healthchecks (FR-36) quedó diferido
en `gap-finder-source-ports` («fase posterior»); los crons no dejan rastro de su última ejecución;
y un `study_run` que se quedó en `RUNNING` porque el proceso se cayó a mitad de pipeline se queda
así **para siempre** (el follow-up del janitor D5 de V2 se anotó honestamente como fuera de
alcance). El operador vuela a ciegas.

Esta V8 «Salud del sistema» (PRD FR-36; handoff §V8) cierra ese gap de observabilidad con **una
vista de solo lectura + los productores normativos mínimos que la hacen honesta**: un ejecutor de
healthchecks que mide de verdad cada fuente y actualiza `source_registry`, sellos de última
ejecución de todos los crons vía key-value, y el janitor de crash-recovery que cierra el follow-up
de V2. El principio rector es el de siempre: **nada fabricado** — una fuente nunca comprobada
muestra «— sin dato», jamás verde.

## What Changes

- **Backend — ejecutor de healthchecks de fuentes (`source-healthcheck`, FR-36)**: se hace REAL el
  `healthcheck()` de cada adaptador (hoy devuelve `UNKNOWN` a propósito): FMP sondea con
  `getProfile({ticker:'AAPL'})` (un `/profile` barato de un ticker permanentemente líquido), FRED
  con `getFxRate('EUR','USD', hoy)` (una observación `DEXUSEU`). Un servicio ejecutor recorre las
  filas `isActive` de `source_registry`, resuelve el adaptador por `code`, mide la latencia de
  pared alrededor del sondeo, mapea a `HEALTHY | DEGRADED | DOWN` (éxito rápido / lento o
  rate-limited / caído) y escribe `health`, `lastHealthcheck` y el nuevo campo `lastLatencyMs` vía
  el handler generado. Corre por **cron** (freshness continua) y por **mutation on-demand** (botón
  «actualizar» de la vista). Una fuente sin adaptador o nunca comprobada se salta honestamente
  (`UNKNOWN`, latencia `null`, «— sin dato»).
- **Backend — janitor de crash-recovery del pipeline (`pipeline-janitor`, follow-up D5 de V2)**:
  cron backend-nativo (calque exacto de los schedulers V5/V6) que barre los `study_run` en estado
  no-terminal (`QUEUED`/`RUNNING`) cuyo `updatedAt` es más antiguo que `STALE_RUN_MINUTES` → los
  transiciona a `FAILED` con `error: 'timeout/crash janitor'`, **preservando BR-GAPFINDER-018**
  (`studyId` sigue `NULL`, `finishedAt` a la hora de barrido, `currentStep: null`). Idempotente y
  honesto: un run fresco dentro del umbral NUNCA se toca.
- **Backend — sellos de ejecución de crons (key-value del BC `tools`)**: cada cron de gap-finder
  escribe al terminar `gapFinder.cron.<job>.lastRunAt` (TIMESTAMP) y `gapFinder.cron.<job>.lastResult`
  (STRING). Se seedean a boot con `value: null` vía `TOOLS_KEY_VALUE_SEEDER` (existen desde el
  arranque para que la vista no mienta con celdas vacías). Los DOS crons existentes (vigilancia V5,
  shadow-review V6) reciben una edición pequeña para sellar también.
- **Backend — query de salud del sistema (`system-health-view`)**: query GraphQL
  `gapFinderSystemHealth` (protegida con `@Auth('gapFinder.health.access')` — permiso NUEVO) que
  agrega server-side: (a) `sources[]` desde las filas de `source_registry`; (b) `crons[]` uniendo
  un catálogo de crons en código (nombre + expresión `@Cron` + gate de env) con los sellos
  key-value; y (c) `pipeline` — la salud del pipeline sobre datos REALES de hoy: runs colgados
  (`study_run` no-terminal con `updatedAt` más antiguo que el MISMO umbral del janitor), fallos
  recientes con su último error, cuarentena de ingesta sin resolver agrupada por regla/fuente
  (BR-005), y frescura FX por par (`rateDate` + `ingestedAt` de la última fila, sin-dato si no
  hay). La mutation `gapFinderRefreshSourceHealth` (`@Auth('gapFinder.health.run')`) dispara el
  ejecutor bajo demanda.
- **Frontend — vista V8 «Salud del sistema» (`system-health-view`)** (`/gap-finder/workbench/health`):
  grid `1.4fr 1fr` con tabla de fuentes (nombre+tipo, último check, latencia mono, badge
  Éxito/Degradado/Caído con punto) y tabla de crons (nombre, expresión cron mono, última ejecución,
  badge de resultado), calcando la estructura de tablas de iam/tag; **más una fila de salud del
  pipeline** (extensión aprobada más allá del mockup) con tres tarjetas de solo lectura sobre datos
  reales: runs colgados/fallidos (marcados «colgado — el janitor lo pasará a FAILED»), cuarentena de
  ingesta pendiente, y frescura FX por par. Botón de refresco que llama a la mutation. Además se
  **enciende el input `healthUrl`** (hoy dormido, `null` en todas partes) de `WorkbenchPageShell` en
  TODAS las páginas del workbench, apuntando a esta ruta. Navegación gateada por
  `gapFinder.health.access`, tokens semánticos, `sin-dato` de primera clase, `formatEsNumber`,
  paridad i18n es/en.

## Capabilities

### New Capabilities

- `source-healthcheck`: el ejecutor de healthchecks (FR-36) — sondeo barato por fuente con latencia
  medida, mapeo honesto a HEALTHY/DEGRADED/DOWN, actualización de `source_registry`
  (`health`/`lastHealthcheck`/`lastLatencyMs`), disparo por cron y por mutation on-demand, y skip
  honesto (UNKNOWN, sin fabricar) de fuentes sin adaptador o inactivas.
- `pipeline-janitor`: el cron de crash-recovery que barre `study_run` huérfanos en estado
  no-terminal con `updatedAt` obsoleto → `FAILED('timeout/crash janitor')` preservando la semántica
  de BR-GAPFINDER-018, idempotente y honesto; cierra el follow-up D5 de V2.
- `system-health-view`: la observabilidad de fondo — sellos key-value de última ejecución escritos
  por TODOS los crons de gap-finder, la query `gapFinderSystemHealth` que agrega fuentes + crons +
  salud del pipeline (runs colgados/fallidos, cuarentena pendiente, frescura FX), la mutation de
  refresco, y la vista de workbench V8 (tablas del mockup + fila de pipeline aprobada como
  extensión) con el cableado de `healthUrl` en todas las páginas.

### Modified Capabilities

<!-- Ninguna capacidad existente cambia sus REQUISITOS. Los crons de vigilancia (V5) y shadow-review
     (V6) reciben una edición aditiva (escribir su sello key-value al terminar) que NO altera su
     contrato de comportamiento; se documenta en Impact, no como cambio de requisito. -->

## In scope

- Ejecutor de healthchecks (FR-36): `healthcheck()` real en `FmpAdapter` y `FredAdapter` (sondeo
  barato, mapeo por taxonomía de error), servicio ejecutor que mide latencia y actualiza
  `source_registry` vía handler generado, disparado por cron (lock/env nuevos) y por mutation.
- Nuevo campo `lastLatencyMs` (int nullable) en `source-registry.aurora.yaml` + regeneración del
  módulo (única forma honesta de mostrar latencia por fila cron-refrescada).
- Janitor de crash-recovery (`@Cron`, advisory lock id nuevo, gate por env
  `GAP_FINDER_STUDY_RUN_JANITOR_ENABLED`) que barre runs no-terminales obsoletos a `FAILED`
  preservando BR-018, sin tocar runs frescos.
- Sellos key-value de crons: seeding a boot (`value: null`) vía `TOOLS_KEY_VALUE_SEEDER`, escritura
  al terminar cada run vía `TOOLS_KEY_VALUE_CONFIG`, incluidos los dos crons preexistentes.
- Query `gapFinderSystemHealth` (agregación server-side de fuentes + crons con matemática honesta,
  `sin-dato` nunca fabricado) + mutation `gapFinderRefreshSourceHealth`.
- Fila de salud del pipeline en la query y la vista (extensión aprobada más allá del mockup §V8),
  solo lectura sobre datos reales de hoy: (a) runs colgados — `study_run` no-terminal con
  `updatedAt` más antiguo que el MISMO `STALE_RUN_MINUTES` del janitor (única fuente de verdad del
  umbral), marcados «colgado — el janitor lo pasará a FAILED» — más el conteo de `FAILED` recientes
  con su último `error`; honesto sobre lo que NO ve: los fallos de gate (BR-016/017) no crean run y
  por tanto no aparecen aquí; (b) cuarentena de ingesta sin resolver (`isResolved = false`, BR-005)
  agrupada por `ruleViolated` y `source`; (c) frescura FX por par — `rateDate` (frescura de la
  tasa) + `ingestedAt` (última escritura) de la fila más reciente de cada par, sin-dato si no hay
  filas.
- Dos permisos nuevos: `gapFinder.health.access` (query/vista) y `gapFinder.health.run` (mutation),
  seedeados `roleIds: []`.
- Vista V8 completa (tablas fuentes/crons del handoff, estados obligatorios, sin-dato de primera
  clase, es-ES, i18n es/en), navegación gateada, y cableado de `healthUrl` en todas las páginas del
  workbench.
- Tests: unit (mapeo de estado del healthcheck por taxonomía de error + overlay de latencia,
  ventana de obsolescencia del janitor, agregadores de la query, derives de la vista), servicio del
  ejecutor y del janitor, e2e de la query/mutation citando las reglas nuevas.

## Out of scope

- **Backups y disco (honestamente EXCLUIDOS)**: las tarjetas de Backups (último dump, restore
  verificado) y Disco (`hlm-progress`, GB usados) del handoff §V8 quedan FUERA. No tienen fuente de
  datos dentro de Catalyst: los backups y el disco viven a nivel de infraestructura/n8n, y NFR-05
  mantiene n8n fuera de Catalyst. Mostrar una tarjeta de backup sin un restore verificado real sería
  exactamente el tipo de dato fabricado que este BC prohíbe («un backup sin restore verificado no
  cuenta como backup»). Se difiere a una integración de infra que exponga esas métricas.
- **Crons de Telegram/n8n (FR-37/FR-38, nivel infra)**: los avisos Telegram y los flujos n8n son
  transporte a nivel de infraestructura; el catálogo de crons de esta vista lista SOLO los crons
  backend-nativos de gap-finder (vigilancia, shadow-review, healthcheck, janitor). Un cron que no
  vive en Catalyst no se inventa una fila.
- **V7 «Costes de IA» (agregados `ai_*`)**: diferido a Fase 4. Esta V8 no toca `ai-usage`,
  `ai-price` ni `ai-task-config`.
- **Cobertura de `historical-price`**: la única métrica de calidad de datos que queda fuera de la
  fila de pipeline (definir «cobertura» por ticker/rango exige criterio de universo que no existe
  aún); ampliación futura. La cuarentena y la frescura FX SÍ entran (extensión aprobada, ver In
  scope). La bandeja OPERATIVA de cuarentenas (resolver, re-ingerir) sigue siendo su propia
  superficie: aquí solo se MUESTRA el conteo pendiente, no se gestiona.
- **Historial/serie temporal de healthchecks**: `source_registry` guarda solo el ÚLTIMO check
  (`lastHealthcheck`/`health`/`lastLatencyMs`). No se persiste una serie histórica de latencias ni
  un gráfico de disponibilidad (requeriría un agregado nuevo; fuera de alcance).
- **Alertas/notificaciones cuando una fuente cae**: la vista MUESTRA el estado; no dispara avisos
  (eso es transporte n8n/Telegram, fuera de alcance por NFR-05).

## Program context (multi-change)

| Paso | Cambio | Estado |
| --- | --- | --- |
| Fundación BC + ingesta/engine/FX/precios/backtest | `add-gap-finder-*` (6 cambios) | archivados 2026-07-05/06 |
| V2 Lanzar estudio (pipeline) | `add-gap-finder-study-pipeline` | archivado 2026-07-11 |
| V3 Informe (verdict header) | `add-gap-finder-report-verdict-header` | archivado 2026-07-10 |
| V4 Evolución del ticker | `add-gap-finder-evolution-view` | archivado 2026-07-10 |
| V1 Bandeja de triaje | `add-gap-finder-triage-view` | archivado 2026-07-12 |
| V5 Decisiones y watchlist | `add-gap-finder-decisions-watchlist` | archivado 2026-07-13 |
| V6 Post-mortem + cron sombra | `add-gap-finder-postmortem-review` | archivado 2026-07-14 |
| **V8 Salud del sistema** | **`add-gap-finder-system-health`** | **este cambio** |
| V7 Costes de IA | — | diferido a Fase 4 |

## Business rules affected

- **BR-GAPFINDER-005 — `mantiene`**: la cuarentena ruidosa de ingesta no cambia su semántica. Esta
  V8 la LEE (conteo de pendientes por `ruleViolated`/`source` en la fila de pipeline — precisamente
  la visibilidad que la regla persigue: nada rechazado desaparece sin rastro) pero no la escribe ni
  la resuelve; la bandeja operativa de cuarentenas sigue siendo su propia superficie.
- **BR-GAPFINDER-016 — `mantiene`**: el gate de dedupe del lanzamiento no cambia. El janitor solo
  actúa sobre runs YA creados que se quedaron huérfanos; nunca crea ni evita crear un `study_run`.
- **BR-GAPFINDER-017 — `mantiene`**: la validación live del ticker no cambia. El janitor no valida
  tickers ni llama a la fuente; solo transiciona estado de runs obsoletos.
- **BR-GAPFINDER-018 — `mantiene`**: el `study_run` refleja EJECUCIÓN, no resultado. El janitor
  PRESERVA la regla al cerrar un run huérfano: `studyId` sigue `NULL`, `finishedAt` se fija, y los
  estados terminales ponen `currentStep: null`. La transición de crash-recovery a `FAILED` es
  exactamente la que la regla ya prevé para un fallo, aplicada por un supervisor externo en vez de
  por el orquestador que se cayó.

### Nuevas

- BR-GAPFINDER en `gap-finder/source-registry` — Honestidad del healthcheck: el `health` de una
  fuente refleja SIEMPRE una medición real (`HEALTHY` = sondeo con éxito y latencia bajo umbral;
  `DEGRADED` = respuesta lenta sobre el umbral de latencia o rate-limited; `DOWN` = caída/timeout/error
  de red); una fuente sin adaptador implementado, inactiva o nunca comprobada permanece `UNKNOWN` con
  `lastHealthcheck`/`lastLatencyMs` en `null` y se renderiza «— sin dato», NUNCA verde; `lastLatencyMs`
  se persiste solo cuando el sondeo produjo respuesta real (HEALTHY/DEGRADED), `null` para DOWN; el
  ejecutor jamás fabrica un estado para una fuente que no puede alcanzar.
- BR-GAPFINDER en `gap-finder/study-run` — Crash-recovery del janitor: un `study_run` en estado
  no-terminal (`QUEUED`/`RUNNING`) cuyo `updatedAt` es más antiguo que `STALE_RUN_MINUTES` se
  transiciona a `FAILED` con `error: 'timeout/crash janitor'`, preservando BR-GAPFINDER-018
  (`studyId` `NULL`, `finishedAt` fijado, `currentStep: null`); un run fresco dentro del umbral NUNCA
  se toca (evita cerrar un run legítimamente en curso); la operación es idempotente (un run ya
  `FAILED`/`DONE` nunca se re-procesa) y solo el janitor la ejecuta.

## Harness rules applicable

- **HR-FLOWS-001 — COMPLY (blocking, `backend/src/@api/**` + `backend/src/@app/**`)**: la query
  `gapFinderSystemHealth` y la mutation `gapFinderRefreshSourceHealth` siguen la anatomía
  protocol-flow del precedente `judgment/`/`pipeline/`: handler(s) compuesto(s) en
  `@app/gap-finder/<area>/application/`, resolver GraphQL slim (`parse → handler.main() → return`) en
  `@api/gap-finder/<area>/resolvers/`, barrel-and-spread en `gap-finder.module.ts`. El ejecutor, el
  janitor y sus schedulers van en `@app/gap-finder/shared/services/` (infraestructura provider-only),
  igual que la vigilancia de V5.
- **HR-MODULES-001 — COMPLY (blocking, `backend/src/@api/**/*.module.ts`)**: sin shadow modules;
  schedulers + servicios + resolvers se registran en el `gap-finder.module.ts` generado (bloques
  MANUALLY MAINTAINED existentes).
- **HR-CODEGEN-001 — COMPLY (blocking)**: la edición del YAML `source-registry` + regeneración del
  módulo se hace con la CLI (`catalyst-schema` + `catalyst-cli`); las ediciones a ficheros generados
  (`gap-finder.module.ts`, `gap-finder.seed.ts`, i18n, navegación workbench) se hacen directamente y
  `.origin` reconcilia en la próxima regeneración.
- **HR-BARRELS-001 — COMPLY (informational)** y **HR-BARRELS-002 — COMPLY (blocking)**: imports por
  barrel (`@app/gap-finder/source-registry`, `@app/gap-finder/sources`, `@app/gap-finder/study-run`);
  se consume el port `TOOLS_KEY_VALUE_CONFIG`/`TOOLS_KEY_VALUE_SEEDER` desde `@bridges/tools/key-value/ports`.
- **HR-ACL-001 — COMPLY (blocking, content-blocked)**: los tipos GraphQL y enums (`GapFinderSourceRegistryHealthEnum`,
  `GapFinderStudyRunStatusEnum`, `ToolsKeyValueTypeEnum`) se consumen del barrel codegen `@api/graphql`;
  sin `as unknown as`.
- **HR-MODES-001 — COMPLY (informational)**: solution mode — se implementa lo que la V8 pide, sin
  generalizar (umbrales de latencia/obsolescencia como constantes, no key-value; catálogo de crons en
  código; sin fabricar métricas que el handoff no muestra).
- **HR-BRIDGES-001 / HR-PORTS-001 — aplican al consumo de `tools`**: el acceso a key-value es
  cross-BC por su port ya registrado globalmente (`TOOLS_KEY_VALUE_CONFIG` / `TOOLS_KEY_VALUE_SEEDER`
  vía `BridgesModule`); no se inyecta el servicio de `tools` directamente. El resto del cambio es
  intra-BC `gap-finder`; los ports de fuentes (`ProfileProvider`, `FxRateProvider`) son internos ya
  existentes.

## Security gate

**FIRES.** El cambio añade superficie GraphQL nueva (query `gapFinderSystemHealth` + mutation
`gapFinderRefreshSourceHealth`) con DOS permisos nuevos (`gapFinder.health.access` de lectura,
`gapFinder.health.run` para disparar el ejecutor — separación por menor privilegio: ver el estado no
autoriza a consumir presupuesto FMP con sondeos), y TRES crons backend-nativos nuevos/tocados que
escriben vía handlers generados y vía el port key-value. La mutation consume presupuesto de fuente
externa (sondeos FMP/FRED), superficie que el security-review debe cubrir. Tarea `/security-review`
en contexto FRESH materializada en `tasks.md` ANTES del gate de verificación final.

## Impact

- **Backend**:
  - Schema: `blueprint/gap-finder/source-registry.aurora.yaml` (+ `lastLatencyMs` int nullable) → regen
    del módulo `source-registry`.
  - `healthcheck()` real en `backend/src/@app/gap-finder/sources/infrastructure/adapters/{fmp/fmp.adapter.ts,fred/fred.adapter.ts}`.
  - Nuevos `@app/gap-finder/shared/services/gap-finder-source-healthcheck.{scheduler,service}.ts`
    (cron + ejecutor) y `gap-finder-study-run-janitor.{scheduler,service}.ts` (cron janitor).
  - Sellos key-value: nuevo seeder de claves (`value: null`) y escritura al terminar en los cuatro
    schedulers (los dos nuevos + edición aditiva de `gap-finder-surveillance.scheduler.ts` y
    `gap-finder-shadow-review.scheduler.ts`).
  - Nueva query/mutation: handler(s) en `@app/gap-finder/<health-area>/application/`, resolver(s) en
    `@api/gap-finder/<health-area>/resolvers/` + SDL, catálogo de crons en código. El handler de la
    query LEE además (vía handlers generados) `study_run` (colgados/fallidos), `ingestion_quarantine`
    (pendientes) y `fx_rate` (última fila por par) para la fila de pipeline — sin superficie de
    escritura nueva.
  - `gap-finder.seed.ts`: región MANUALLY MAINTAINED con `gapFinder.health.access` y
    `gapFinder.health.run` (`roleIds: []`).
  - `gap-finder.module.ts`: providers de los crons/ejecutor + spread de los resolvers; regeneración de
    tipos `@api/graphql`.
- **Frontend**: nueva feature `workbench/features/health/` (página + tabla de fuentes + tabla de
  crons + botón de refresco), data-access (`system-health.graphql.ts`), ruta + item de navegación
  workbench gateado por `gapFinder.health.access`, i18n `gap-finder` (es/en); cableado de
  `[healthUrl]` en el `WorkbenchPageShell` de todas las páginas del workbench.
- **Datos**: un cambio de schema aditivo (`lastLatencyMs`); claves key-value nuevas seedeadas a boot;
  escrituras nuevas de `source_registry` (healthchecks) y transiciones de `study_run` (janitor). No
  se borra ni se migra dato existente.
- **Tests**: unit (mapeo de estado + overlay latencia, ventana de obsolescencia, agregadores de la
  query, derives frontend) + servicio del ejecutor y del janitor + e2e acceptance
  (`backend/test/acceptance/gap-finder/`) citando las reglas nuevas de honestidad/crash-recovery.
