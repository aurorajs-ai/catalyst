# Design — add-gap-finder-system-health

## Context

V8 «Salud del sistema» es la capa de observabilidad del BC gap-finder. No añade lógica de negocio
del analista: cierra dos deudas técnicas documentadas y honestas y les da una ventana única.

1. **FR-36 (ejecutor de healthchecks) quedó diferido**: `source_registry` nace con `health: UNKNOWN`
   y ningún proceso lo mide (los `healthcheck()` de los adaptadores devuelven `UNKNOWN` a propósito;
   la spec `gap-finder-source-ports` lo dejó como «fase posterior»). Los dos seeders (`fmp`, `fred`)
   crean la fila UNKNOWN y así se queda para siempre.
2. **El janitor D5 de V2 quedó como follow-up**: un `study_run` fire-and-forget cuyo proceso se cae a
   mitad de pipeline queda en `RUNNING` con `finishedAt: null` para siempre — no hay supervisor. Se
   anotó explícitamente «fuera de alcance» en `add-gap-finder-study-pipeline` para no fingir
   auto-reparación.

El principio rector es el mismo del PRD (§2.3) y de las decisiones bloqueadas por el usuario:
**nunca fabricar**. Una fuente que no se pudo comprobar muestra «— sin dato», no verde. Un cron que
nunca corrió muestra «— sin dato», no un tick falso. Backups y disco quedan FUERA porque no hay
fuente honesta dentro de Catalyst (NFR-05 mantiene n8n/infra fuera). La honestidad ES la feature.

### Fuentes verificadas

- `blueprint/gap-finder/source-registry.aurora.yaml` — el agregado de fuentes: `code` (clave natural
  única: `fmp`, `fred`, …), `capabilities` jsonb, `isActive` boolean (interruptor administrativo,
  distinto de `health`), `lastHealthcheck` dateTime nullable (NULL = nunca comprobado, estado
  esperable), `health` enum `HEALTHY|DEGRADED|DOWN|UNKNOWN` default `UNKNOWN`. Sus notas confirman:
  «la ejecución de healthchecks llega en fase posterior» = ahora. NO tiene campo de latencia — se
  añade (D3).
- `backend/src/@app/gap-finder/sources/infrastructure/ports/source-adapter.port.ts` — el contrato:
  `SourceAdapter { id, capabilities, healthcheck(): Promise<HealthStatus> }`; `HEALTH_STATUS` (mapea
  1:1 el enum del YAML) y `CAPABILITY`. El `healthcheck()` «es parte del contrato hoy pero NO cableado
  a runtime en Fase 2a (FR-36 es non-goal de Fase 2b)» — este cambio lo cablea.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/fmp.adapter.ts` — `FmpAdapter`
  (`id='fmp'`), `getProfile(assetId)` = un `GET /profile?symbol=<ticker>`; `healthcheck()` devuelve
  `UNKNOWN`. `backend/.../fred/fred.adapter.ts` — `FredAdapter` (`id='fred'`), `getFxRate(base,quote,date)`
  = un `GET /series/observations` (solo `quote==='USD'`); `healthcheck()` devuelve `UNKNOWN`.
- `backend/src/@app/gap-finder/sources/domain/errors/` — taxonomía tipada: `SourceDownError`,
  `SourceRateLimitedError`, `SourceNotFoundError`. Es la base del mapeo de estado (D1).
- `backend/src/@app/gap-finder/ingestion/application/{fmp,fred}-source-registry.seeder.ts` — siembra
  idempotente find-or-create de las dos filas con `health: UNKNOWN`; NUNCA pisa una fila existente
  (un admin que apaga `isActive` sobrevive reboots).
- `backend/src/@app/gap-finder/shared/services/gap-finder-surveillance.{scheduler,service}.ts` y
  `gap-finder-shadow-review.{scheduler,service}.ts` — **el calque exacto de los crons**: `@Cron` fino +
  servicio testeable, gate `..._ENABLED !== 'false'`, `pg_try_advisory_lock(<id>)` de sesión sobre
  cliente dedicado (`$client.connect()`), unlock fuera de `finally` (no-unsafe-finally), delegación
  total. **Locks reservados**: 982374871 (token-retention), 674519283 (northwind-stock), 553214789
  (surveillance V5), 447829163 (shadow-review V6). `ScheduleModule` ya importado en `gap-finder.module.ts`
  SIN `forRoot` desde V5.
- `blueprint/gap-finder/study-run.aurora.yaml` — `status` enum `QUEUED|RUNNING|DONE|FAILED`, `currentStep`
  enum nullable, `studyId` id nullable, `error` text nullable, `startedAt` NOT NULL, `finishedAt`
  dateTime nullable, `updatedAt` dateTime nullable (auditing). Base del janitor (D2).
- `blueprint/gap-finder/business-rules/study-run.md` — BR-016/017/018. BR-018: `studyId` solo se rellena
  en `DONE`; `FAILED` lleva `error`+`finishedAt` y `currentStep: null`; el progreso jamás se finge.
  BR-016/017: los fallos de gate (dedupe, ticker desconocido, fuente caída al lanzar) NO crean run —
  acota honestamente lo que el conteo de la fila de pipeline puede ver.
- `blueprint/gap-finder/ingestion-quarantine.aurora.yaml` — `source` varchar, `ruleViolated` varchar,
  `payload` jsonb, `isResolved` boolean (false = pendiente de revisión humana, el eje de la bandeja;
  BR-005: nada rechazado desaparece sin rastro). Base del bloque de cuarentena de la fila de pipeline.
- `blueprint/gap-finder/fx-rate.aurora.yaml` — clave natural `(baseCurrency, quoteCurrency, rateDate)`;
  `rateDate` = día hábil FRED de la tasa; `ingestedAt` NOT NULL («toda tasa persistida debe declarar
  cuándo se resolvió, para poder auditar su frescura»). Base del bloque de frescura FX.
- `backend/.claude/skills/catalyst-tools/SKILL.md` — key-value: port `TOOLS_KEY_VALUE_CONFIG`
  (`getKeyValue`/`setKeyValue(key, value, type)`) para runtime, `TOOLS_KEY_VALUE_SEEDER`
  (`seedAll(items, {conflictTarget, conflictUpdateFields})`) para seeding a boot con `value: null`;
  ambos globales vía `BridgesModule`. Clave ≤ 64 chars, dot-notation. `setKeyValue` no cachea SECRET;
  aquí los sellos son TIMESTAMP/STRING, no secretos.
- `backend/src/@app/gap-finder/gap-finder.seed.ts` — permisos: bloques generados CRUD + regiones
  MANUALLY MAINTAINED hand-written (`gapFinder.engine`, `gapFinder.pipeline`, `gapFinder.judgment`) con
  `roleIds: []` y UUIDs fijos. Base para `gapFinder.health.*` (D7).
- `frontend/.../workbench/ui/workbench-page-shell/workbench-page-shell.component.ts` — `healthUrl =
  input<string | null>(null)`: dormido; cuando se setea, pinta un enlace «salud» en el estado de error.
  Se enciende en todas las páginas (D8).
- `frontend/.../workbench/features/{decisions,postmortem}/` — calques de composición: `decisions` para
  tablas (calque iam/tag), `postmortem` para vista de datos con `WorkbenchPageShell`. `formatEsNumber`,
  `NullableValue` («— sin dato»), tokens semánticos.
- `design_handoff_valuation_gap_finder/README.md` §V8 (líneas 94-96) — layout: grid `1.4fr 1fr`; izq
  tabla de fuentes (nombre+tipo, último check, latencia mono, badge Éxito/Degradado/Caído con punto) +
  tabla de crons (nombre, expresión cron mono, última ejecución, badge); dcha Backups + Disco (FUERA).
  «En modo degradado la fuente caída pasa a Caído, check antiguo, latencia —».
- `gap-finder/PRD-valuation-gap-finder-v1.1.md` FR-35/36 (adaptadores + registro con healthcheck),
  FR-37/38 (Telegram/n8n = infra, FUERA), NFR-03/05.

## Decisions

### D1 — Sondeo de healthcheck por fuente + mapeo de estado por taxonomía de error

El `healthcheck()` de cada adaptador —hoy un `return UNKNOWN` placeholder— se hace REAL. Cada
adaptador conoce su sondeo barato y representativo:

- **FMP** (`FmpAdapter.healthcheck()`): `getProfile({ ticker: 'AAPL' })` → un solo `GET /profile?symbol=AAPL`.
  AAPL es un ticker permanentemente líquido y siempre presente; un perfil bien formado prueba que la
  ruta autenticada de FMP responde. Es la MISMA llamada que el gate de validación live de V2 (barata,
  conocida).
- **FRED** (`FredAdapter.healthcheck()`): `getFxRate('EUR', 'USD', <hoy>)` → una observación `DEXUSEU`.
  EUR/USD es la serie FX más publicada; una observación reciente prueba que FRED responde.

**Mapeo de estado (lo hace el adaptador, por su taxonomía de error tipada):**

| Resultado del sondeo | `HealthStatus` |
| --- | --- |
| Respuesta bien formada | `HEALTHY` |
| `SourceRateLimitedError` (la fuente responde pero throttlea) | `DEGRADED` |
| `SourceNotFoundError` sobre el ticker/serie de sondeo conocido-bueno (anómalo: responde pero no da el dato esperado) | `DEGRADED` |
| `SourceDownError` / timeout / error de red / cualquier error inesperado | `DOWN` |

`SourceNotFoundError` sobre AAPL/EUR-USD NO es «ticker no reconocido» (esos existen siempre): es la
fuente comportándose raro → DEGRADED, no DOWN. Colapsar todo error en DOWN sería deshonesto (BR-017
ya distingue not-found de down en el pipeline).

**Overlay de latencia (lo hace el EJECUTOR, no el adaptador):** el ejecutor mide la latencia de pared
alrededor de `adapter.healthcheck()`. Si el adaptador devolvió `HEALTHY` pero la latencia supera
`DEGRADED_LATENCY_MS`, el ejecutor **degrada a `DEGRADED`**. Separación limpia: el adaptador dueño de
la semántica de error, el ejecutor dueño de la dimensión temporal (que es transversal a todas las
fuentes).

- `DEGRADED_LATENCY_MS = 2000` (2 s), constante. Justificación: un `GET` único a una API financiera
  devuelve normalmente en <500 ms (p95 < 1 s); 2 s es un techo generoso que marca degradación real sin
  falsos positivos por jitter de red. El timeout del `HttpClient` ya existente, si se agota, aflora como
  `SourceDownError` → DOWN (no como latencia alta).

**Alternativa rechazada**: enriquecer el contrato `healthcheck(): Promise<{status, latencyMs}>`. Lo
rechazamos: la latencia es medición de pared que el ejecutor ya tiene «gratis» cronometrando la
llamada; meterla en el contrato obligaría a cada adaptador a cronometrarse a sí mismo (duplicación) y a
migrar los adaptadores/tests existentes sin ganancia. El contrato `Promise<HealthStatus>` se mantiene.

**Alternativa rechazada**: un endpoint `/health`/`/status` dedicado de cada API en vez de una llamada
de capacidad real. FMP/FRED no exponen un healthcheck estable y gratuito; una llamada de capacidad real
(profile/observation) mide lo que de verdad usa el pipeline. Es la señal honesta.

### D2 — Ejecutor de healthchecks: servicio + cron + mutation on-demand

Placement (`catalyst-project-structure`: infraestructura de fondo → `@app/<bc>/shared/services/`,
provider-only en el module), calcando V5/V6:

- `gap-finder-source-healthcheck.service.ts` (**testeable, sin `@Cron`**): recorre las filas
  `isActive = true` de `source_registry` (vía `GapFinderGetSourceRegistriesHandler`), resuelve el
  adaptador por `code` desde un mapa `code → SourceAdapter` (construido inyectando los adaptadores
  registrados: `FmpAdapter`, `FredAdapter`, agrupados por su `.id`). Para cada fuente con adaptador:
  cronometra `adapter.healthcheck()`, aplica el overlay de latencia (D1), y **escribe** `health`,
  `lastHealthcheck: now` y `lastLatencyMs` vía `GapFinderUpdateSourceRegistryByIdHandler` (generado —
  conserva `@ApplySchema` + auditing). `lastLatencyMs` se persiste solo si el estado final es
  `HEALTHY`/`DEGRADED` (respuesta real); para `DOWN` se escribe `lastLatencyMs: null`. Una fuente
  **sin adaptador** (código futuro como `marketaux`) o **inactiva** se **salta honestamente**: no se
  escribe nada, su `health` permanece como estaba (UNKNOWN si nunca se comprobó). Devuelve un resumen
  `{ probed, healthy, degraded, down, skippedNoAdapter }` para el log y el sello.
- `gap-finder-source-healthcheck.scheduler.ts` (**fino `@Cron`**): `@Cron('*/15 * * * *', { name:
  'gap-finder-source-healthcheck', timeZone: 'UTC' })` = cada 15 minutos (freshness continua sin
  martillar la cuota: 2 fuentes × 1 llamada × 4/h = 8 llamadas/h). Gate
  `GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED !== 'false'` (por defecto ON; se apaga en entornos sin FMP/FRED).
  Advisory lock de sesión `pg_try_advisory_lock(318924756)` — **id NUEVO y distinto** de los reservados.
  Unlock fuera de `finally` (no-unsafe-finally). Escribe su sello (D4) al terminar.
- **Mutation on-demand** `gapFinderRefreshSourceHealth` (D5): el mismo `service.run()`, disparado por
  el botón «actualizar» de la vista. El «último check» de la vista puede así refrescarse manualmente
  además del cron. Consume presupuesto de fuente (sondeos) → gate por permiso propio `gapFinder.health.run`
  (D7) y cubierto por el security-review.

**Alternativa rechazada**: solo cron (sin mutation). El handoff §V8 muestra el «último check» como dato
vivo; un operador que sospecha una caída quiere confirmar YA, no esperar al próximo tick de 15 min. El
coste (dos permisos, dos sondeos por clic) es bajo y la mutation reusa el mismo servicio. Se incluye,
gated por menor privilegio.

**Alternativa rechazada**: probar TODAS las filas incluidas las `isActive = false`. Una fuente
desactivada administrativamente no debe consumir cuota ni cambiar su `health` (que es una medición, no
una decisión); la vista muestra su último estado conocido con la marca de inactiva. Solo se sondean las
activas.

### D3 — `source_registry.lastLatencyMs`: el único campo de schema nuevo (aditivo)

El handoff muestra latencia por fila de fuente, SIEMPRE (no solo tras un refresco manual). Para una fila
refrescada por cron, la latencia debe persistir. `source_registry` no tiene dónde guardarla → se añade:

```yaml
- name: lastLatencyMs
  type: int
  nullable: true
  description: |
    Latencia en milisegundos del último healthcheck con respuesta real (HEALTHY/DEGRADED). NULL cuando
    la fuente está DOWN (no hubo round-trip sano que medir) o nunca se comprobó (UNKNOWN) — se renderiza
    «— sin dato», nunca 0. Medida de pared por el ejecutor alrededor del sondeo del adaptador (FR-36).
```

Cambio ADITIVO (columna nullable): no rompe datos existentes; las dos filas seedeadas la tienen `null`
hasta el primer healthcheck. Requiere regen del módulo `source-registry` (`catalyst generate`), tarea
explícita. El resto del agregado no cambia.

**Alternativa rechazada**: guardar la latencia en un key-value o en un agregado nuevo de «serie de
salud». Un key-value global no es por-fila; un agregado nuevo es una serie histórica (fuera de alcance,
solo guardamos el ÚLTIMO check). La latencia pertenece semánticamente a la fila de la fuente, junto a
`lastHealthcheck` y `health`. La columna es el hogar correcto.

**Alternativa rechazada**: mostrar latencia solo del refresco on-demand (transitoria, sin persistir) y
«— sin dato» para las filas cron. Peor UX y contradice el handoff (latencia siempre visible). Persistir
es lo honesto.

### D4 — Sellos de ejecución de crons vía key-value (`tools`)

La tabla de crons del handoff necesita «última ejecución» + un badge de resultado. El estado de un cron
(cuándo corrió por última vez, con qué resultado) es config runtime observable → **key-value del BC
`tools`** (el checklist de plataforma: «valor modificable sin redeploy» = un timestamp que cambia cada
run). Diseño de claves (dot-notation, ≤ 64 chars):

| Cron | `lastRunAt` (TIMESTAMP) | `lastResult` (STRING) |
| --- | --- | --- |
| Vigilancia (V5) | `gapFinder.cron.surveillance.lastRunAt` | `gapFinder.cron.surveillance.lastResult` |
| Shadow-review (V6) | `gapFinder.cron.shadowReview.lastRunAt` | `gapFinder.cron.shadowReview.lastResult` |
| Source-healthcheck (V8) | `gapFinder.cron.sourceHealthcheck.lastRunAt` | `gapFinder.cron.sourceHealthcheck.lastResult` |
| Study-run janitor (V8) | `gapFinder.cron.studyRunJanitor.lastRunAt` | `gapFinder.cron.studyRunJanitor.lastResult` |

(La más larga, `gapFinder.cron.sourceHealthcheck.lastResult` = 43 chars < 64.)

- **Seeding a boot** (`TOOLS_KEY_VALUE_SEEDER.seedAll(..., { conflictTarget: ['id'], conflictUpdateFields:
  ['key','type','description'] })`, EXCLUYENDO `value`): las 8 claves nacen con `value: null` y una
  `description` para que la vista NO muestre celdas vacías engañosas antes del primer run, y para que un
  reboot no pise un valor ya escrito. Nuevo seeder `gap-finder-cron-stamps.seeder.ts` (calque del patrón
  de seeder BPP del SKILL) o extensión del seeder existente; UUIDs fijos por clave.
- **Escritura al terminar** (`TOOLS_KEY_VALUE_CONFIG.setKeyValue(key, value, type)`): cada scheduler, al
  cerrar su run (éxito o error controlado), escribe `lastRunAt = now` (TIMESTAMP) y `lastResult` (STRING:
  el mismo resumen que ya loguea, p. ej. `'ok: 2 healthy, 0 degraded, 0 down'` o `'error: <mensaje>'`).
  Los DOS crons preexistentes (surveillance, shadow-review) reciben esta **edición aditiva** (inyectar el
  port + una llamada `setKeyValue` en el `finally`/tras el run) — no cambia su comportamiento, solo deja
  rastro.

El sello se escribe SIEMPRE que el run se ejecuta (incluso si otro nodo tenía el lock, ese nodo escribe;
el que se salta por lock no re-sella — honesto: sella quien ejecuta). Un fallo al sellar se loguea y no
tumba el cron.

**Alternativa rechazada**: un agregado nuevo `cron_run` en gap-finder. Sobre-ingeniería para 4 crons y un
solo «último valor» por cron; el key-value de `tools` es exactamente la herramienta de plataforma para
esto (el checklist de `tools` lo prescribe). Rechazada.

**Alternativa rechazada**: leer el estado de los jobs del `SchedulerRegistry` de `@nestjs/schedule`. Da
la expresión cron y si el job existe, pero NO la última ejecución ni su resultado (no lo persiste), y es
por-proceso (no sobrevive un reinicio ni refleja qué nodo corrió). El sello key-value es la única fuente
honesta de «cuándo corrió por última vez y con qué resultado».

### D5 — Query `gapFinderSystemHealth` + mutation `gapFinderRefreshSourceHealth`

Anatomía protocol-flow (HR-FLOWS-001), calcando `judgment`/`pipeline`. Área nueva
`@app/gap-finder/system-health/` (application) + `@api/gap-finder/system-health/` (resolvers + graphql),
registradas por barrel-and-spread en `gap-finder.module.ts`.

**Query `gapFinderSystemHealth`** (`@Auth('gapFinder.health.access')`), agrega server-side (no llama a
la fuente live — lee estado ya persistido):

- `sources[]`: desde las filas no borradas de `source_registry` (`GapFinderGetSourceRegistriesHandler`),
  cada una `{ code, health, isActive, lastHealthcheck, lastLatencyMs, capabilities }`. El orden y el
  «tipo» (fundamentals/fx/…) se derivan de `capabilities` en el frontend.
- `crons[]`: se **une** un **catálogo de crons en código** (`GAP_FINDER_CRON_CATALOG`: `[{ job,
  displayKey, cronExpression, envGate, stampPrefix }]` — la expresión `@Cron` vive en el decorador, que
  es código, no en key-value; el catálogo la declara junto al prefijo de sello) con los sellos leídos por
  `getKeyValue`. Por cron: `{ name, cronExpression, enabled (env), lastRunAt, lastResult, lastStatus }`,
  donde `lastStatus` = `ok`/`error`/`unknown` derivado del prefijo de `lastResult` (o `unknown` si el
  sello es `null` → «— sin dato»). El catálogo es la fuente de verdad de QUÉ crons existen; sin sello =
  nunca corrió = «— sin dato», no una fila ausente.
- `pipeline` (**extensión aprobada más allá del mockup** — vista completa: fuentes, crons, pipeline,
  cuarentena, FX). Tres bloques de SOLO LECTURA sobre datos reales de hoy:
  - `stuckRuns[]` + `recentFailures`: los `study_run` no-terminales (`QUEUED`/`RUNNING`, no borrados)
    con `updatedAt` más antiguo que **el MISMO `STALE_RUN_MINUTES` del janitor** — la constante se
    exporta desde el módulo del janitor y la consume este agregador: **única fuente de verdad**; si el
    umbral cambia, la vista y el barrido no pueden discrepar. Cada uno viaja con `{ id, ticker, status,
    currentStep, updatedAt }` y el frontend los etiqueta «colgado — el janitor lo pasará a FAILED»
    (la vista ANTICIPA lo que el janitor hará, no lo hace ella). `recentFailures` = conteo de runs
    `FAILED` con `finishedAt` dentro de `RECENT_FAILURES_DAYS = 7` + el `error` del más reciente.
    **Honestidad sobre el alcance del conteo** (BR-016/017/018): los fallos de GATE no crean run —
    un ticker desconocido (422) o una fuente caída al lanzar (503) no aparecen aquí; este bloque ve
    solo runs que superaron los gates y fallaron (o colgaron) DESPUÉS. Y de BR-018: `currentStep` de
    un run colgado es el último paso REAL escrito, nunca progreso fingido.
  - `quarantine`: total de `ingestion_quarantine` con `isResolved = false` (BR-005) + desglose
    agrupado por `(ruleViolated, source)` con su conteo. Solo lectura: resolver una cuarentena sigue
    siendo la bandeja operativa, no esta vista. Cero pendientes = 0 real (aquí 0 SÍ es un dato: la
    tabla existe y está vacía), distinto del sin-dato de una fuente jamás medida.
  - `fxFreshness[]`: por cada par distinto `(baseCurrency, quoteCurrency)` presente en `fx_rate`, la
    fila más reciente por `rateDate`: `{ pair, rateDate, ingestedAt }` — `rateDate` mide la frescura
    de la TASA (día hábil FRED), `ingestedAt` cuándo la escribimos por última vez (dos frescuras
    distintas, ambas se muestran). Tabla vacía → `fxFreshness: []` y la vista renderiza «— sin dato»
    (no se fabrica un par ni una fecha).

**Decisión: la fila de pipeline se agrega SERVER-SIDE dentro de `gapFinderSystemHealth`**, no
componiendo queries CRUD generadas desde el frontend. Razones (precedente V6, «shared truth»):
(1) el umbral de colgado ES la constante del janitor — solo el backend puede importarla; duplicarla en
el frontend crearía el drift exacto que D6 evita; (2) el agrupado de cuarentena por
`(ruleViolated, source)` y el «último por par» de FX son agregaciones, no listados — hacerlas en cliente
significa traer N filas para quedarse con un conteo (el anti-patrón N+1 de listados que este proyecto ya
decidió no agravar); (3) una sola query = una sola verdad y un solo estado de shell en la vista. El
coste (tipos GraphQL nuevos en la respuesta) es marginal: la query ya existe para fuentes+crons.
**Alternativa rechazada**: frontend componiendo `gapFinderGetStudyRuns` + `gapFinderGetIngestionQuarantines`
+ `gapFinderGetFxRates` generadas. Además del drift del umbral y el N+1, cada CRUD generado exige su
permiso CRUD (`studyRun.access`, `ingestionQuarantine.access`, `fxRate.access`) — el operador de salud
necesitaría TRES permisos ajenos en vez del suyo (`gapFinder.health.access`), rompiendo D7.

**Mutation `gapFinderRefreshSourceHealth`** (`@Auth('gapFinder.health.run')`): dispara
`sourceHealthcheckService.run()` y devuelve el `sources[]` actualizado (para que la vista repinte sin
un segundo round-trip). Idempotente (re-sondea; el estado converge al real).

Toda la matemática (mapeo de latencia a badge, derivación de `lastStatus`) que sea numérica se redondea/
normaliza en backend; el frontend solo deriva presentación. `null`/sin-dato nunca se coacciona a 0.

**Alternativa rechazada**: que el frontend lea los CRUD generados de `source_registry` + los key-value
sueltos y agregue en cliente. Repartiría el catálogo de crons y la derivación de estado entre cliente y
servidor, multiplicaría lecturas y arriesgaría discrepancias. La agregación server-side es la única
verdad, calcada de la filosofía de V5/V6.

### D6 — Janitor de crash-recovery del `study_run`

Cierra el follow-up D5 de V2. Placement idéntico a los otros crons (`@app/gap-finder/shared/services/`).

- `gap-finder-study-run-janitor.service.ts` (**testeable**): carga los `study_run` en estado
  **no-terminal** (`status IN (QUEUED, RUNNING)`, `deletedAt IS NULL`) cuyo `updatedAt` es más antiguo
  que `STALE_RUN_MINUTES`. Para cada uno, lo transiciona a `FAILED` vía `GapFinderUpdateStudyRunByIdHandler`
  (generado) con **exactamente la semántica de BR-018**: `status: FAILED`, `error: 'timeout/crash janitor'`,
  `finishedAt: now`, `currentStep: null`, y `studyId` intacto (sigue `NULL` — un run huérfano nunca llegó
  a PERSISTENCE). Devuelve `{ swept }` para el log/sello.
- `gap-finder-study-run-janitor.scheduler.ts` (**fino**): `@Cron('*/15 * * * *', { name:
  'gap-finder-study-run-janitor', timeZone: 'UTC' })` = cada 15 min. Gate
  `GAP_FINDER_STUDY_RUN_JANITOR_ENABLED !== 'false'`. Advisory lock `pg_try_advisory_lock(265417839)` —
  **id NUEVO y distinto** de todos los reservados. NO consume FMP (solo DB), así que su cadencia no está
  atada a la ventana FMP. Escribe su sello (D4).

**`STALE_RUN_MINUTES = 30`** (constante, **exportada** desde el módulo del janitor). Justificación: el
pipeline de V2 (INGESTION → CALCULATION → PERSISTENCE) completa en segundos-a-pocos-minutos; un run que
lleva 30 min en no-terminal es inequívocamente un proceso caído, no uno legítimamente lento. La ventana
de 30 min sobre un cron de 15 min recupera un run huérfano en ~30-45 min. El umbral se compara contra
`updatedAt` (auditing lo toca en cada transición de paso), no contra `startedAt`: un run que avanza
pasos refresca `updatedAt` y nunca se barre por error. La exporta el janitor y la IMPORTA el agregador
de la fila de pipeline de D5 (única fuente de verdad: lo que la vista marca «colgado» es exactamente lo
que el janitor barrerá).

**Barre `QUEUED` además de `RUNNING`**: un proceso que se cae justo tras crear el run `QUEUED` (antes de
transicionar a `RUNNING`) deja el mismo huérfano; el umbral de obsolescencia protege al `QUEUED` recién
creado (fresco, `updatedAt` reciente → no se toca). Es la misma clase de crash; barrer ambos estados
no-terminales es completitud honesta, no scope-creep. El caso 1 de BR-018 (creación = `QUEUED`,
`studyId: null`) se preserva: solo se barre un `QUEUED` OBSOLETO.

**Sin transacción multi-fila**: cada barrido es una escritura independiente e idempotente (un run ya
`FAILED`/`DONE` no vuelve a estado no-terminal, así que no se re-procesa); una fila que falle no revierte
las demás (calque del skip-por-ítem de V5/V6).

**Alternativa rechazada**: barrer solo `RUNNING` (lo textual del D5 de V2). Dejaría los `QUEUED`
huérfanos sin cerrar. Como el umbral ya protege los frescos, incluir `QUEUED` es estrictamente más
honesto sin coste.

### D7 — Permisos: dos nuevos, por menor privilegio (`gapFinder.health.access` + `.run`)

La superficie de datos de salud (fuentes, crons) es transversal a las operaciones del BC — no encaja en
ningún permiso CRUD existente (`sourceRegistry.access` es el CRUD del agregado, no la vista de
observabilidad agregada; `studyRun.access` es otro agregado). Se crea un permiso de LECTURA nuevo:

- **`gapFinder.health.access`** — gatea la query `gapFinderSystemHealth` y el item de navegación de la
  vista V8. Es el operador/analista que vigila el sistema.
- **`gapFinder.health.run`** — gatea la mutation `gapFinderRefreshSourceHealth`. Se SEPARA de `.access`
  a propósito (menor privilegio): disparar sondeos on-demand **consume presupuesto de fuente externa**
  (llamadas FMP/FRED); ver el estado no debe autorizar a gastarlo. El cron NO usa permiso (es interno).

Ambos se seedean en una región MANUALLY MAINTAINED de `gap-finder.seed.ts` con `roleIds: []` (asignación
rol↔permiso es manual vía panel IAM, convención del proyecto), UUIDs fijos, calcando las regiones
`gapFinder.judgment`/`gapFinder.pipeline`.

**Alternativa rechazada**: reutilizar un permiso existente (p. ej. `gapFinder.sourceRegistry.access`).
La salud del sistema es una superficie de datos DISTINTA (agrega fuentes + crons + estado de pipeline),
no el CRUD de una tabla; y no queríamos que quien administra el CRUD de fuentes herede automáticamente la
vista de operaciones, ni al revés. A diferencia de V6 (que reusó `judgment.access` por ser LOS MISMOS
datos que V5), aquí los datos son nuevos → permiso nuevo. Justificación registrada para el security-review.

**Alternativa rechazada**: un solo permiso `gapFinder.health.access` para query + mutation. La mutation
gasta cuota externa; un solo permiso violaría menor privilegio. Dos permisos.

### D8 — Vista V8 «Salud del sistema» + cableado de `healthUrl`

`frontend/.../workbench/features/health/`:

- `health.page.ts` — default export, calque de `postmortem.page.ts`/`decisions.page.ts`:
  `listContainerClass('standalone')`, `provideTranslocoScope('gap-finder')` + `provideIcons`,
  `au-workbench-page-header` (icono p. ej. `lucideActivity`/`lucideHeartPulse`, título «Salud del
  sistema», subtítulo del handoff), `WorkbenchPageShell` con los estados obligatorios. **La página posee
  strings y derives; los hijos son renderers dumb.** Datos: `gapFinderSystemHealth` vía composable de
  data-access con `fetchPolicy: 'network-only'` (un estado de salud cacheado mentiría). Botón «Actualizar»
  → mutation `gapFinderRefreshSourceHealth` → repinta `sources[]`.
- Grid `1.4fr 1fr`. **Izquierda**: tabla de fuentes (calque de la estructura de tablas iam/tag) — nombre
  + tipo (derivado de `capabilities`), último check (`lastHealthcheck` con `NullableValue` → «— sin dato»
  si null), latencia mono (`lastLatencyMs` + « ms», «—» si null o DOWN), badge Éxito/Degradado/Caído con
  punto de color (tokens semánticos: success/warning/destructive; UNKNOWN/inactiva → muted «— sin dato»).
  Tabla de crons — nombre, expresión cron mono, última ejecución (`lastRunAt` → «— sin dato» si null),
  badge de `lastStatus`.
- **Derecha**: las tarjetas Backups y Disco del handoff quedan FUERA (proposal Out of scope). En su lugar,
  o bien se deja la columna con una tarjeta honesta «Backups y disco: gestionados a nivel de
  infraestructura (n8n), fuera de Catalyst» (nota explícita, no un placeholder numérico), o se colapsa el
  grid a una sola columna. **Decisión de composición**: mostrar la nota honesta (comunica POR QUÉ no está,
  en vez de dejar un hueco que parezca un bug); se resuelve en la fase de composición con el skill de
  layout.
- **Fila de salud del pipeline** (debajo del grid fuentes/crons del mockup — **extensión aprobada**;
  grid `1fr 1fr 1fr`, tres `WorkbenchCard` dumb que consumen el bloque `pipeline` de la MISMA query,
  derives en la página):
  - `stuck-runs-card.component.ts` — «Runs del pipeline»: lista corta de runs colgados (`ticker` +
    `status`/`currentStep` + antigüedad de `updatedAt` es-ES) con el badge ámbar «colgado — el janitor
    lo pasará a FAILED» (la vista anticipa, no actúa), más el stat de `FAILED` recientes (conteo 7d +
    último `error` truncado). Sin colgados ni fallos → estado positivo explícito («pipeline limpio»),
    con la nota honesta de alcance: «los fallos de gate (ticker desconocido, fuente caída al lanzar)
    no crean run y no se cuentan aquí» (BR-016/017) — copy en i18n, visible en tooltip/nota de la card.
  - `quarantine-card.component.ts` — «Cuarentena de ingesta»: stat del total pendiente (`isResolved =
    false`) + microlista por `(ruleViolated, source)` con conteo mono. Cero pendientes = «0» real con
    lectura positiva (aquí 0 es dato, no sin-dato); enlaza a la bandeja operativa si existe ruta, sin
    botones de resolución aquí (solo lectura).
  - `fx-freshness-card.component.ts` — «Frescura FX»: fila por par (`EUR/USD` mono) con `rateDate`
    (frescura de la tasa) e `ingestedAt` (última escritura) formateadas es-ES; array vacío → «— sin
    dato» de primera clase (nunca se fabrica par ni fecha).
  Los tres derives (antigüedad relativa, truncado de error, orden de pares) viven en la página; las
  cards son renderers puros. Tokens semánticos ONLY, `NullableValue`, `formatEsNumber`.
- Numérica en mono/tabular-nums, es-ES (`formatEsNumber`), `sin-dato` como chip/valor de primera clase,
  nunca 0 ni celda vacía. Tokens semánticos ONLY (los colores hardcodeados del queue-manager son el
  anti-patrón a evitar).
- Navegación: item «Salud del sistema» en `workbench.navigation.ts`, icono registrado en `provideIcons`,
  permiso `gapFinder.health.access`. Ruta `health` en `workbench.routes.ts` (sin `:id` — vista agregada).
  i18n: claves nuevas en scope `gap-finder` es/en (labels de columnas, badges Éxito/Degradado/Caído,
  empties `NoSourcesFound`/`NoCronsFound`-style, nota de backups/disco).
- **Cableado de `healthUrl`**: el input `healthUrl` de `WorkbenchPageShell` (hoy `null` en todas las
  páginas) se setea a `/gap-finder/workbench/health` en TODAS las páginas del workbench que usan el shell
  (triage, decisions, evolution, report, postmortem, backtesting, launch…). Así, el estado de error de
  cualquier vista ofrece un salto a la salud del sistema. Cambio mínimo y aditivo por página.

### D9 — Enums y tipos: del barrel codegen (`@api/graphql`)

`GapFinderSourceRegistryHealthEnum` (HEALTHY/DEGRADED/DOWN/UNKNOWN), `GapFinderStudyRunStatusEnum`
(QUEUED/RUNNING/DONE/FAILED), `GapFinderStudyRunCurrentStepEnum` y `ToolsKeyValueTypeEnum`
(TIMESTAMP/STRING) se consumen del barrel `@api/graphql` (HR-ACL-001). El `HEALTH_STATUS`/`HealthStatus`
del port de fuentes ya mapea 1:1 el enum; el ejecutor traduce entre el `HealthStatus` del dominio de
fuentes y el `GapFinderSourceRegistryHealthEnum` del schema en la frontera del handler (misma disciplina
que los seeders existentes).

## Test strategy

TDD activo (red → green → refactor) para todo lo hand-written; los ficheros `@aurora-catalyst-generated`
quedan excluidos (source-registry regenerado, i18n, navegación). Runner por workspace:
`pnpm --filter aurora-back test -- <fichero>`, `pnpm --filter aurora-front test -- <fichero>`.

- **Backend unit**:
  - Mapeo de estado del healthcheck: éxito → HEALTHY; `SourceRateLimitedError` → DEGRADED;
    `SourceNotFoundError` sobre el sondeo conocido-bueno → DEGRADED; `SourceDownError`/timeout/error
    inesperado → DOWN. Overlay de latencia: HEALTHY con latencia > `DEGRADED_LATENCY_MS` → DEGRADED;
    latencia persistida solo para HEALTHY/DEGRADED, `null` para DOWN.
  - Ejecutor: recorre solo `isActive`; resuelve adaptador por `code`; fuente sin adaptador → skip honesto
    (sin escritura, sin fabricar); escribe `health`/`lastHealthcheck`/`lastLatencyMs` por fila; resumen
    correcto.
  - Janitor: barre `QUEUED`/`RUNNING` con `updatedAt` > `STALE_RUN_MINUTES` → FAILED con
    `error='timeout/crash janitor'`, `finishedAt` fijado, `currentStep: null`, `studyId` intacto; un run
    fresco dentro del umbral NO se toca; un run `DONE`/`FAILED` no se re-procesa (idempotencia). Cada test
    debe FALLAR si se rompe la lógica (no tautológico).
  - Agregadores de la query: `sources[]` desde filas; `crons[]` uniendo catálogo + sellos; sello `null` →
    `lastStatus: unknown`/«— sin dato» (no fila ausente, no fabricado); derivación de `lastStatus` desde
    el prefijo de `lastResult`.
  - Agregadores de la fila de pipeline: `stuckRuns` usa EXACTAMENTE el `STALE_RUN_MINUTES` importado del
    janitor (un run fresco no aparece; uno obsoleto sí — el test debe FALLAR si alguien duplica/desalinea
    el umbral); `recentFailures` cuenta solo `FAILED` con `finishedAt` dentro de la ventana y expone el
    último `error`; agrupado de cuarentena por `(ruleViolated, source)` con total correcto y 0 real
    cuando no hay pendientes; `fxFreshness` devuelve la fila más reciente por par por `rateDate` y `[]`
    con tabla vacía (nunca un par fabricado).
  - Sellos: el scheduler escribe `lastRunAt`/`lastResult` al terminar (éxito y error); un fallo de
    `setKeyValue` se loguea y no tumba el cron.
- **Backend e2e** (`backend/test/acceptance/gap-finder/`): `gapFinderSystemHealth` devuelve fuentes+crons
  sobre un seed con una fila comprobada y una nunca comprobada (esta última con `health: UNKNOWN`,
  latencia `null`, «— sin dato»); `gapFinderRefreshSourceHealth` actualiza el estado; 401/403 sin el
  permiso correspondiente (`.access` para la query, `.run` para la mutation). Tests citando
  **`@rule BR-GAPFINDER-027`** (honestidad del healthcheck) y **`@rule BR-GAPFINDER-028`** (crash-recovery
  del janitor).
- **Frontend unit**: derives presentacionales — badge de fuente por `health` (colores semánticos +
  «— sin dato» para UNKNOWN/inactiva), latencia «—» para DOWN/null, badge de cron por `lastStatus`,
  mapeo de estados del shell, tipo de fuente derivado de `capabilities`. `NullableValue` renderiza
  «— sin dato» donde el dato es null.
- Los resolvers se cubren por code-review + e2e (limitación Jest+`@Auth` ESM); los handlers se testean
  directo.

## Risks

- **Presupuesto FMP/FRED del cron de healthcheck**: cada 15 min × 2 fuentes = 8 llamadas/h + los
  refrescos on-demand. Volumen bajo y acotado; el gate por env lo apaga en entornos sin conexión live.
  Si en el futuro hay muchas fuentes, la cadencia se relaja o se escalona (fuera de alcance ahora).
- **Sondeo con un ticker fijo (AAPL) / serie fija (EUR-USD)**: si FMP deslistara AAPL o FRED retirara
  DEXUSEU (improbable), el sondeo daría DEGRADED (SourceNotFoundError sobre conocido-bueno) — un falso
  DEGRADED. Aceptado: es un evento extraordinario y visible; el ticker/serie de sondeo es una constante
  fácil de cambiar. Documentado como constante, no key-value (solution mode).
- **Overlay de latencia y jitter de red**: un pico de red puntual podría marcar DEGRADED un HEALTHY real.
  El cron de 15 min lo corrige en el siguiente tick (converge al estado real); el badge no dispara
  alertas (solo muestra). Umbral 2 s elegido generoso para minimizar falsos positivos.
- **Doble registro de `ScheduleModule.forRoot()`**: evitado — `ScheduleModule` ya está importado sin
  `forRoot` desde V5; los dos crons nuevos solo añaden providers. Vigilar en review que nadie añada
  `forRoot`.
- **Colisión de advisory locks**: los dos ids nuevos (318924756, 265417839) se eligen distintos de los
  cuatro reservados; documentarlos en los docblocks junto a los existentes. Un descuido colisionando ids
  haría que dos crons se excluyeran mutuamente (uno se saltaría). Verificable en review.
- **Sello key-value escrito por el nodo que ejecuta**: en multi-nodo, el que gana el lock ejecuta y sella;
  el resto se salta sin re-sellar. Correcto (sella quien corre), pero el `lastRunAt` refleja el último run
  EJECUTADO, no un intento por nodo. Es la semántica deseada.
- **Regen del módulo `source-registry`**: añadir `lastLatencyMs` regenera el módulo; auditar el `.origin`
  y las ediciones MANUALLY MAINTAINED (los dos seeders, el CRUD) para que la regen no las pise
  (convención del BC).
