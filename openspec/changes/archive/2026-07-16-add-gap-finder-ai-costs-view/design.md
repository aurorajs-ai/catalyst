# Design — add-gap-finder-ai-costs-view

## Context

V7 «Costes de IA» es la ventana de observabilidad sobre la capa de IA que la Fase 4A
(`add-gap-finder-ai-layer`) construyó. No añade lógica de negocio ni productores: **lee** lo que 4A
ya escribe (`ai_usage`, `ai_task_config`, `ai_price`, el key-value `gapFinder.ai.monthlyBudgetUsd`) y
lo presenta. Es el análogo LIMPIO de la V6 post-mortem / del `BudgetCheckService`: una agregación de
solo lectura sobre un agregado protegido cuyo YAML **excluye `sum`/`count`** (append-only), así que
todos los totales se computan en el handler en código de aplicación, exactamente como
`BudgetCheckService.computeMonthToDate`. Cierra el programa en 9/9 vistas.

El principio rector es el de todo el programa (PRD §2.3, decisiones bloqueadas por el usuario):
**nunca fabricar**. Un consumo sin tarifa vigente (`costUsd: null`, BR-029) se excluye de las sumas
pero se **contabiliza y superficia** («N llamadas sin tarifa»), nunca se esconde ni se convierte en un
0 falso. Con cero filas `ai_usage` (capa inerte hasta que el operador la active) todos los widgets
muestran estados de vacío/«sin dato» REALES — esta es la diferencia frente al cascarón vacío vetado:
los estados son honestos porque el dato PUEDE existir, no un placeholder permanente.

### Fuentes verificadas

- `blueprint/gap-finder/ai-usage.aurora.yaml` — el libro contable: `calledAt` dateTime NOT NULL (eje
  temporal), `provider` varchar NOT NULL, `model` varchar NOT NULL, `task` varchar NOT NULL (indexado),
  `inputTokens`/`outputTokens`/`cachedTokens` int nullable, **`costUsd` decimal[12,6] nullable**
  (NULL = sin tarifa vigente, honesto), `studyRunId` id nullable (FK many-to-one a `GapFinderStudyRun`
  — no todo consumo ocurre dentro de un estudio), `promptVersion` nullable. **`excludedOperations`
  incluye `sum` Y `count`** → agregación obligatoria en aplicación.
- `blueprint/gap-finder/ai-task-config.aurora.yaml` — el mapa editable: `task` varchar NOT NULL **unique**
  (clave natural), `provider`/`model` varchar NOT NULL (editables en runtime, FR-27), `params`/`fallback`
  jsonb nullable. **`updateById` NO está excluido** → la mutation generada existe.
- `blueprint/gap-finder/ai-price.aurora.yaml` — el tarifario versionado: `(provider, model, validFrom)`
  único; `inputPerMtok`/`outputPerMtok`/`cachedPerMtok` decimal[12,4] nullable. Las filas distintas
  `(provider, model)` son el catálogo de modelos con tarifa conocida.
- `backend/src/@app/gap-finder/ai/application/budget-check.service.ts` — `BudgetCheckService.checkBudget(now,
  handlerMeta): Promise<{ exceeded, monthToDateUsd, budgetUsd: number|null }>`. Resuelve el presupuesto
  (key-value `gapFinder.ai.monthlyBudgetUsd` → fallback env `AI_MONTHLY_BUDGET_USD` → fail-open con
  `budgetUsd: null`), computa el month-to-date SUMANDO `ai_usage.costUsd` con `where` acotado a los
  límites de **mes UTC** (`Date.UTC(y, m, 1)` … `Date.UTC(y, m+1, 1)`), **ignorando las filas con
  `costUsd` null**. Es la ÚNICA fuente de verdad del gasto del mes y del presupuesto.
- `blueprint/gap-finder/business-rules/ai-usage.md` — **BR-GAPFINDER-029** (contabilidad obligatoria,
  `costUsd` null honesto). Esta vista LEE la contabilidad y honra la honestidad del coste en presentación.
- `backend/src/@app/gap-finder/system-health/{application,domain}/` + `@api/gap-finder/system-health/`
  — el calque de anatomía protocol-flow: handler `@Injectable` que inyecta los `Get*Handler` generados
  y lee con `where` acotado + `Promise.all`, agregadores puros en `domain/`, SDL **hand-written**
  (`gap-finder-system-health.graphql`, consumido por codegen → tipos `@api/graphql` con sufijo
  `...Graphql`), resolver fino `@Resolver()` + `@Auth(...)` clase-nivel + `mapX()` de casteo de enums,
  barrel `GapFinderSystemHealthHandlers`/`GapFinderSystemHealthApiResolvers` spreadeado en
  `gap-finder.module.ts`. Post-mortem (`@app/gap-finder/judgment/application/post-mortem.handler.ts`)
  es el mismo patrón dentro de un flow existente.
- Handlers generados a reutilizar: `GapFinderGetAiUsagesHandler`, `GapFinderGetAiTaskConfigsHandler`,
  `GapFinderGetAiPricesHandler` (lectura con `main(queryStatement, undefined, handlerMeta)`), y la
  mutation `GapFinderUpdateAiTaskConfigByIdHandler` con input `GapFinderUpdateAiTaskConfigByIdInput`
  (`@api/graphql`).
- `backend/src/@app/gap-finder/gap-finder.seed.ts` — permisos CRUD generados
  (`gapFinder.aiTaskConfig.update` YA existe) + regiones MANUALLY MAINTAINED (`gapFinder.judgment.*`,
  `gapFinder.health.*`) con `roleIds: []` y UUIDs fijos. Base para `gapFinder.aiCosts.access` (D8).
- `frontend/.../workbench/features/{health,postmortem}/` — el calque de «data view»: página
  default-export, fetch vía `*.graphql.ts` (escape hatch Apollo, `fetchPolicy: 'network-only'`,
  `normalize*()` colapsa `undefined`→`null`), `WorkbenchPageShell` con 5 estados, `*.derive.ts` puros,
  hijos dumb, `au-workbench-page-header` (icono+título+subtítulo, patrón dashboard), `provideIcons` +
  `provideTranslocoScope('gap-finder')`, `listContainerClass('standalone')`, `useBreadcrumbs`. Rutas sin
  `resolve` (la página fetchea en su constructor).
- `frontend/.../workbench/ui/monotonicity-chart/` — el calque de gráfica de **barras** (ECharts): set
  de 3 ficheros (`.component.ts` wrapper dumb, `.options.ts` builder puro, `.options.spec.ts`).
  `AuroraChart` desde el sub-barrel `@src/src/@aurora/components/chart` (NUNCA el barrel raíz `@aurora`
  — excluye echarts ~186KB, solo entra en rutas lazy). SIN `styleUrls`/`styles` (esquiva el budget
  `anyComponentStyle` 4kB/8kB); altura por clase Tailwind. Tokens `--chart-1..5` resueltos en runtime
  vía `getComputedStyle` + rasterización canvas (zrender no parsea `oklch()`); MutationObserver 50ms
  sobre `<html>`/`<body>` `class` re-lee el tema y reconstruye el `computed` de opciones. `formatEsNumber`
  dentro del `formatter` JS del tooltip (el canvas no corre pipes). `--chart-1..5` confirmados en
  `frontend/src/styles.css` (claro+oscuro, theme-swappable).
- `frontend/.../workbench/ui/nullable-value/` — `formatEsNumber(value, digits)` (es-ES, Intl cacheado)
  en `es-number-format.ts`; `au-nullable-value` (`value: number|null`, `suffix`, `digits`, `noDataLabel`)
  = el chip «— sin dato» de primera clase. Siblings `es-timestamp-format.ts`, `es-date-only-format.ts`.
- `frontend/.../workbench/workbench.navigation.ts` — nav HAND-AUTHORED (no regenerada): un `NavItem`
  raíz con `items:` planos; V7 AUSENTE. Los tipos (`layout/sidebar/types.ts`) soportan subgrupos
  recursivos (`NavSubItem.items?: NavSubItem[]`).
- `design_handoff_valuation_gap_finder/README.md` §V7 (líneas 90-92) — layout: fila de 3 stats S
  (gasto del mes mono grande «de X € presupuestados»; coste medio por estudio + delta vs mes anterior;
  presupuesto con `hlm-progress` + marcador de umbral al 80% —línea ámbar— y campana); fila `1.3fr 1fr`:
  barras apiladas mensuales por proveedor (ECharts, `--chart-1..5`, leyenda arriba, tooltip €) +
  selector tarea→proveedor/modelo editable («el cambio aplica a los estudios siguientes»).
- `gap-finder/PRD-valuation-gap-finder-v1.1.md` FR-27 (mapa tarea→provider/model editable sin redeploy),
  FR-28 (vista mensual acumulada por proveedor/modelo/tarea), FR-29 (presupuesto con umbral + hard cap).

## Decisions

### D1 — Agregación server-side en una query `gapFinderAiCosts` (no composición en cliente)

Toda la vista se sirve de **una** query GraphQL de solo lectura, `gapFinderAiCosts`, agregada
server-side, calcando `gapFinderSystemHealth`. Área nueva `@app/gap-finder/ai-costs/` (application +
domain) + `@api/gap-finder/ai-costs/` (resolvers + graphql), registradas por barrel-and-spread en
`gap-finder.module.ts`.

- Handler compuesto `AiCostsHandler` (`@Injectable`) inyecta los `Get*Handler` generados
  (`GapFinderGetAiUsagesHandler`, `GapFinderGetAiTaskConfigsHandler`, `GapFinderGetAiPricesHandler`) y
  `BudgetCheckService` (de `@app/gap-finder/ai`). Lee con `where` acotado + `Promise.all`, delega TODA
  la matemática a agregadores puros en `domain/`.
- SDL hand-written `gap-finder-ai-costs.graphql` con los tipos de respuesta (`GapFinderAiCosts`,
  `GapFinderAiCostsBudget`, `GapFinderAiCostsMonthlyProvider`, `GapFinderAiCostsTask`); resolver fino
  `@Query('gapFinderAiCosts')` con `@Auth('gapFinder.aiCosts.access')` clase-nivel + `mapAiCosts()`.

**¿Nueva área `ai-costs/` o extender el flow `ai/`?** Área nueva. El `ai/` es la INFRAESTRUCTURA de la
capa (middleware, budget-check, cost-calculator, providers) — la superficie de vista de costes es un
concern distinto (agregación de presentación). Separarla mantiene el middleware limpio y calca
`system-health` (que también es un área de vista propia, no dentro de `sources/`). `BudgetCheckService`
se REUTILIZA (se importa por barrel `@app/gap-finder/ai`), no se duplica.

**Alternativa rechazada**: que el frontend componga las paginate CRUD generadas
(`gapFinderGetAiUsages` + `gapFinderGetAiTaskConfigs` + `gapFinderGetAiPrices`) y agregue en cliente.
La rechazamos por las mismas razones que D5 de V8 («shared truth»): (1) el bucketing mensual DEBE
coincidir con los límites de mes UTC del hard cap — solo el backend, reutilizando `BudgetCheckService`,
garantiza esa coincidencia; duplicar la matemática en cliente crearía drift; (2) las sumas por
`(mes, provider)` y por `task` son agregaciones, no listados — hacerlas en cliente significa traer
TODAS las filas `ai_usage` para quedarse con conteos (el anti-patrón N+1 que el proyecto ya decidió no
agravar); (3) cada CRUD generado exige su permiso CRUD (`aiUsage.access`, `aiPrice.access`,
`aiTaskConfig.access`) — el analista de costes necesitaría TRES permisos ajenos en vez del suyo,
rompiendo D8; (4) una query = una verdad = un estado de shell.

### D2 — Bucketing por mes UTC, consistente con el hard cap

Las barras apiladas necesitan N meses; cada barra es un mes. El bucket de una fila `ai_usage` es el
**mes UTC de `calledAt`** — EXACTAMENTE los mismos límites que `BudgetCheckService.computeMonthToDate`
(`Date.UTC(y, m, 1)`), para que «el gasto del mes en curso» de la fila de stats coincida al céntimo con
la última barra de la gráfica y con el hard cap. El gasto del mes en curso y el presupuesto se toman
**directamente de `BudgetCheckService.checkBudget(now, handlerMeta)`** (única fuente de verdad); los
meses históricos se agregan aparte desde las filas `ai_usage` del rango.

**Ventana `AI_COSTS_MONTHS_WINDOW = 6`** (constante en el handler). Justificación: 6 meses da tendencia
suficiente para las barras sin traer un histórico ilimitado; el `where` se acota a `calledAt >= inicio
del mes (hoy − 5 meses) en UTC`. Un rango acotado mantiene la lectura barata (calque del `where`
acotado de `system-health`). La ventana es constante (solution mode), no key-value.

**Agregación de meses vacíos**: si un mes del rango no tiene filas, la barra existe con coste `0` por
proveedor (un mes real sin gasto ES 0, dato honesto — distinto del sin-dato de una métrica no
computable). El eje X siempre muestra los 6 meses.

### D3 — Superficiado honesto del consumo sin tarifa (`costUsd: null`, BR-029)

BR-029: una fila con `costUsd: null` (sin tarifa vigente) es honestidad, no un bug. La agregación:

- **excluye** las filas `costUsd: null` de TODAS las sumas de gasto (igual que `BudgetCheckService`
  ya hace en el month-to-date — coherencia total);
- pero **cuenta** esas filas y las **superficia**: cada bloque agregado (mes/proveedor, tarea, total
  del mes) reporta un `unpricedCalls` (nº de filas con `costUsd: null`). La vista muestra «N llamadas
  sin tarifa» como chip honesto donde lo haya, para que el operador sepa que la cifra de gasto EXCLUYE
  ese consumo — nunca se esconde ni se convierte en 0.

Esto es el análogo del «sin-dato de primera clase» de las otras vistas, aplicado al coste. El
frontend nunca coacciona `null`→`0`; usa `NullableValue` para métricas legítimamente nulas.

### D4 — Coste medio por estudio + delta mes-a-mes con <2 meses de datos

- **Coste medio por estudio** (mes en curso) = `monthToDateUsd` (priced, de `BudgetCheckService`) /
  **nº de `studyRunId` DISTINTOS y no-nulos** entre las filas `ai_usage` del mes en curso. `studyRunId`
  es nullable (consumo fuera de estudio: crons de sentimiento, curación de peers); esas filas cuentan
  para el gasto pero NO para el denominador de «por estudio». Si no hay ningún `studyRunId` distinto
  este mes (cero estudios con consumo) → media `null` → «— sin dato» (nunca división por cero ni 0
  fabricado).
- **Delta vs mes anterior** = `mediaEsteMes − mediaMesAnterior`. Se computa la misma media para el mes
  UTC anterior. **Si no hay mes anterior con datos (< 2 meses de historia, o el mes anterior sin
  estudios)** → delta `null` → «— sin dato». NUNCA un `+100%` fabricado ni un 0. El signo colorea el
  delta (verde a la baja = ahorro, rojo al alza) SOLO cuando el delta es no-nulo.

Toda esta matemática vive en agregadores puros del `domain/` (testeable sin DB). El redondeo a la
escala de presentación (2 decimales para €) se hace en backend; el frontend solo formatea es-ES.

### D5 — Barras apiladas mensuales por proveedor (ECharts, calque `monotonicity-chart`)

Componente de UI nuevo `workbench/ui/ai-cost-stacked-bars/` calcando el set de 3 ficheros de
`monotonicity-chart` (el precedente de BARRAS):

- `ai-cost-stacked-bars.options.ts` — builder PURO `buildAiCostStackedBarsOption(data, theme, labels):
  EChartsCoreOption`. **Una serie `type: 'bar'` por proveedor** con `stack: 'total'`; el eje X son los
  meses (es-ES, `MM/AAAA`); cada serie recibe su color de `--chart-1..5` (resueltos por el wrapper).
  Tooltip con `formatter` JS que formatea € con `formatEsNumber`. Leyenda arriba (nombres de proveedor).
- `ai-cost-stacked-bars.component.ts` — wrapper dumb: `imports: [AuroraChart]` (sub-barrel
  `@src/src/@aurora/components/chart`), plantilla inline `<aurora-chart class="block h-72" [options]="option()" />`,
  SIN `styles`/`styleUrls` (esquiva el budget). MutationObserver 50ms sobre `<html>`/`<body>` `class`
  re-lee `--chart-1..5` (vía `getComputedStyle` + rasterización canvas, porque los colores por-serie se
  hornean en el `option` y `AuroraChart` no los reconstruye solo) y el `computed` de opciones se
  rebuild. Inputs: los buckets mensuales por proveedor ya agregados por la query.
- `ai-cost-stacked-bars.options.spec.ts` — verifica: N series (una por proveedor), stack común, eje X
  = meses, colores asignados de la rampa, `null`/mes vacío → 0 real (no gap fabricado en una serie
  apilada). Tests que FALLARÍAN si la lógica se rompe.

**Alternativa rechazada**: usar el barrel raíz `@aurora` para `AuroraChart`. Rechazada: mete ~186KB de
echarts en el bundle inicial; el sub-barrel solo entra en la ruta lazy `ai-costs`.

### D6 — `task-model-selector`: edición vía la mutation CRUD generada + refetch (no optimista)

Componente de vista nuevo `workbench/ui/task-model-selector/`. Por cada `ai_task_config` (que la query
devuelve en `tasks[]` con su `provider`/`model` actual + coste mensual + coste unitario + `unpricedCalls`
+ los modelos disponibles), renderiza: nombre de tarea, coste mensual y unitario mono, y un `select` de
modelo. Al cambiar el `select`:

- dispara la **mutation CRUD generada `gapFinderUpdateAiTaskConfigById`** (input
  `GapFinderUpdateAiTaskConfigByIdInput` de `@api/graphql`) con el `id` de la config y el nuevo
  `provider`/`model`. Permiso: el CRUD ya existente **`gapFinder.aiTaskConfig.update`** (NO se crea
  permiso de escritura nuevo — la edición del mapa de tareas es la operación CRUD que ese módulo ya
  expone; el selector es solo su UI, FR-27).
- **refetch de `gapFinderAiCosts`** al confirmar (NO optimista). Justificación: una config que falló al
  persistir no debe mostrarse aplicada; el cambio «aplica a los estudios siguientes» no tiene urgencia
  de latencia (no es un flujo interactivo intensivo), así que la corrección de mostrar la verdad del
  servidor pesa más que el ahorro de un round-trip. Refetch mantiene coste mensual/unitario coherentes.
- copy «el cambio aplica a los estudios siguientes» (i18n) — `BudgetedLlmProviderService` resuelve
  `ai_task_config` por llamada, así que el cambio es efectivo para el siguiente estudio, no retroactivo.

**Modelos disponibles**: se derivan de las filas distintas `(provider, model)` de **`ai_price`** (el
tarifario ES el catálogo de modelos con tarifa conocida). Así el operador no puede enrutar una tarea a
un modelo sin tarifa (que produciría `costUsd: null` en cada llamada). La query los devuelve por tarea
(o un catálogo global de `(provider, model)` que el selector filtra). Si `ai_price` está vacío, el
`select` muestra solo el modelo actual (no se bloquea la edición, pero no se ofrecen alternativas
fabricadas).

**Alternativa rechazada**: edición optimista con rollback. Más código y una ventana en la que la vista
miente sobre la config vigente; el refetch es más simple y honesto para una operación de baja frecuencia.

**Alternativa rechazada (scope)**: permitir editar `params`/`fallback` desde el selector. Fuera de
alcance: el handoff muestra solo `select` de modelo/proveedor; `params`/`fallback` se editan en el CRUD
crudo si hace falta. v1 edita `provider`/`model`.

### D7 — Umbral del 80%: constante presentacional (no key-value, no alerta)

FR-29 pide un «umbral de alerta». En v1 es un **marcador visual** (línea ámbar sobre la `hlm-progress`
del presupuesto) + una **campana** — sin disparar avisos (Telegram/n8n es infra, fuera por NFR-05,
precedente de todo el programa). El umbral vive como **constante presentacional frontend**
`AI_BUDGET_THRESHOLD_PCT = 0.8`. Justificación: es puramente visual (el backend no necesita conocerlo —
no hay alerta server-side), un solo marcador, sin necesidad de que el operador lo tune todavía (solution
mode; calque de los umbrales-como-constante de V8). Si un futuro cambio añade una alerta server-side,
se promueve a key-value `gapFinder.ai.budgetThresholdPct`. La campana solo se ilumina cuando
`monthToDate / budget >= 0.8` **y** el presupuesto está configurado (`budgetUsd !== null`).

### D8 — Permiso nuevo de lectura `gapFinder.aiCosts.access` (la edición reusa el CRUD)

La superficie de datos de costes (agregación de `ai_usage` + `ai_task_config` + `ai_price` + presupuesto)
es transversal a los tres agregados CRUD — no encaja en ninguno. Se crea un permiso de LECTURA nuevo,
calcando el precedente de `system-health` (que minteó `gapFinder.health.access` por ser una superficie
de datos nueva, a diferencia de post-mortem que reusó `judgment.access` por ser LOS MISMOS datos que V5):

- **`gapFinder.aiCosts.access`** — gatea la query `gapFinderAiCosts` y el item de navegación V7.
- La **edición** del selector (D6) reusa **`gapFinder.aiTaskConfig.update`** (CRUD generado ya existente).

Menor privilegio: ver los costes ≠ re-enrutar una tarea (que cambia qué modelo/coste tendrán los
estudios siguientes). Un permiso de lectura nuevo + el permiso de escritura CRUD ya existente. Ambos
lados quedan cubiertos por el security-review. `gapFinder.aiCosts.access` se seedea en una región
MANUALLY MAINTAINED de `gap-finder.seed.ts` con `roleIds: []` y UUID fijo (asignación rol↔permiso
manual vía panel IAM, convención del proyecto), calcando la región `gapFinder.health.*`.

**Alternativa rechazada**: reusar `gapFinder.aiUsage.access` (estilo post-mortem). La rechazamos: la
vista NO es el CRUD de `ai_usage` — agrega tres agregados + el presupuesto; y no queremos que quien
administra el CRUD contable herede la vista de operaciones ni al revés. Datos nuevos → permiso nuevo
(la misma lógica que separó `health.access` de los CRUD de fuentes).

### D9 — Presupuesto en modo display-only (edición fuera de la vista)

El handoff §V7 muestra el presupuesto SOLO en display (stat + `hlm-progress` + marcador). La vista NO
lo edita: el presupuesto vive en el key-value `gapFinder.ai.monthlyBudgetUsd`, editable en runtime sin
redeploy desde el panel de administración de key-value de `tools`. Esto honra el espíritu «sin redeploy»
de FR-27 (que se refiere al mapa tarea→provider/model, editable AQUÍ vía el selector, y al presupuesto,
editable en el admin de key-value) sin añadir una superficie de escritura que el handoff no pide.

**Estado del presupuesto sin configurar**: si `budgetUsd === null` (ni key-value ni env — fail-open),
la fila de stats muestra el gasto del mes pero el bloque de presupuesto renderiza «presupuesto no
configurado» honesto (la `hlm-progress` NO se pinta al 100% ni al 0% — eso sería fabricar; se muestra
indeterminada/«— sin dato» con la nota de que no hay tope). El marcador de umbral y la campana quedan
inactivos (no hay base sobre la que calcular el 80%).

### D10 — Estados obligatorios y vacío honesto (dato que PUEDE existir)

`WorkbenchPageShell` con los 5 estados. A diferencia de `health` (que NO tiene estado `empty` porque
fuentes/crons siempre están seedeados), `ai-costs` **SÍ tiene un estado `empty` legítimo**: con cero
filas `ai_usage` (capa inerte hasta que el operador active el middleware), la vista muestra un empty
honesto («aún no hay consumo de IA registrado») con la explicación de que los datos aparecerán cuando
se ejecuten estudios con IA — NO un cascarón permanente. Derive `deriveAiCostsState`:
`loading→'loading'`, `error→'error'`, `totalCalls===0 → 'empty'`, else `'normal'`. Sin `degraded` (no
hay fuente externa que pueda caerse en una lectura agregada). Dentro de `'normal'`, cada widget maneja
su propio sin-dato de grano fino (media por estudio `null`, delta `null`, `unpricedCalls > 0`).

`fetchPolicy: 'network-only'` (un estado de coste cacheado mentiría tras un estudio nuevo o una edición
del selector). El botón/acción de refetch tras la mutation del selector reusa el mismo `load()`.

### D11 — Navegación, ruta e i18n

- Item «Costes IA» en `workbench.navigation.ts` (HAND-AUTHORED, no regenerada), **antes de «Salud del
  sistema»** (orden del prototipo). Shape `{ title, translation, url: '/gap-finder/workbench/ai-costs',
  icon: 'lucideCoins', permission: 'gapFinder.aiCosts.access' }`. Icono `lucideCoins` (lista de iconos
  del handoff) registrado en el `provideIcons` de la página.
- Ruta `ai-costs` en `workbench.routes.ts` (`loadComponent`, **sin `resolve`** — vista agregada que
  fetchea en su constructor, calque de health/postmortem).
- `[healthUrl]="'/gap-finder/workbench/health'"` cableado en el `WorkbenchPageShell` de la página nueva
  (coherencia con V8: el estado de error ofrece salto a salud).
- i18n scope `gap-finder` es/en con paridad: labels de stats (gasto del mes, coste medio por estudio,
  presupuesto), «de X € presupuestados», «sin tarifa», «el cambio aplica a los estudios siguientes»,
  empties (`NoAiUsageFound`-style), «presupuesto no configurado», nombres de tareas si procede.

**Subgrupo «Maestros» (petición antigua del usuario) — DIFERIDO honestamente.** Los tipos de nav
(`NavSubItem.items?: NavSubItem[]`) soportan subgrupos recursivos y `workbench.navigation.ts` es
hand-authored (no regenerada), así que un subgrupo «Maestros» agrupando los CRUDs crudos SERÍA factible
ahí sin tocar el generador. PERO: (1) la petición original apuntaba a la `gap-finder.navigation.ts`
GENERADA (que SÍ se regenera — tocarla es trabajo de CLI/framework mode); (2) requiere verificar que el
renderer del sidebar recurre de verdad sobre `NavSubItem.items` (el tipo lo permite, el template hay que
confirmarlo); (3) es ortogonal a la vista de costes. Se difiere a un cambio propio de framework mode
para no acoplar esta vista de solución a una mejora del generador/navegación. Documentado en el proposal
(Out of scope).

## Test strategy

TDD activo (red → green → refactor) para todo lo hand-written; los ficheros `@aurora-catalyst-generated`
(i18n, navegación generada) quedan excluidos. Runner por workspace: `pnpm --filter aurora-back test --
<fichero>`, `pnpm --filter aurora-front test -- <fichero>`.

- **Backend unit (agregadores puros del `domain/`, sin DB)**:
  - Bucketing mensual UTC: filas repartidas en varios meses UTC se agrupan por `(mes, provider)` con los
    MISMOS límites que `BudgetCheckService` (el gasto del mes en curso agregado coincide al céntimo con
    `checkBudget().monthToDateUsd` — el test FALLA si alguien desalinea el bucketing del hard cap); un
    mes vacío del rango produce 0 real por proveedor, no un gap.
  - Exclusión + conteo de unpriced: filas con `costUsd: null` NO suman al gasto pero SÍ incrementan
    `unpricedCalls` en su bucket/tarea/total (el test FALLA si se cuelan en la suma o si se dejan de
    contar).
  - Media por estudio: `monthToDate / studyRunId distintos no-nulos`; filas sin `studyRunId` cuentan al
    gasto pero no al denominador; cero estudios → media `null` (no división por cero).
  - Delta mes-a-mes: media(mes) − media(mes-1); < 2 meses o mes anterior sin estudios → delta `null`
    (nunca un 0 ni un +100% fabricado); el signo se preserva para el color.
  - Desglose por tarea: cada `ai_task_config` se une con la agregación de `ai_usage` por `task`
    (coste mensual, unitario = coste/llamadas, `unpricedCalls`); una tarea sin consumo → coste 0/media
    `null` honestos; modelos disponibles desde `(provider, model)` distintos de `ai_price`.
  - Reutilización de `BudgetCheckService`: el handler llama a `checkBudget` una vez y usa su
    `monthToDateUsd`/`budgetUsd`; `budgetUsd: null` se propaga como «no configurado» (no 0).
- **Backend e2e** (`backend/test/acceptance/gap-finder/`): `gapFinderAiCosts` sobre un seed con filas
  `ai_usage` en dos meses (una con `costUsd: null`), dos `ai_task_config`, filas `ai_price`; asserta el
  gasto del mes, las barras por proveedor, la media por estudio + delta, el desglose por tarea con
  `unpricedCalls`, y que la fila null se excluye de la suma pero se cuenta. 401/403 sin
  `gapFinder.aiCosts.access`. La edición: `gapFinderUpdateAiTaskConfigById` con
  `gapFinder.aiTaskConfig.update` actualiza `provider`/`model`; 401/403 sin ese permiso. Citando
  **`@rule BR-GAPFINDER-029`** (honestidad del coste `null`).
- **Frontend unit**: derives presentacionales — `deriveAiCostsState` (loading/error/empty/normal;
  `totalCalls===0 → empty`), formateo del gasto/presupuesto, marcador de umbral 80% (activo solo con
  `budgetUsd !== null`), delta `null` → «— sin dato» sin color, `unpricedCalls > 0` → chip «N sin
  tarifa», media `null` → `NullableValue`. Builder de la gráfica (`ai-cost-stacked-bars.options.spec`):
  N series por proveedor, stack común, colores de la rampa, mes vacío → 0 real. Flujo del selector:
  cambiar el `select` invoca la mutation con el `id` + nuevo modelo y dispara refetch (no optimista);
  modelos disponibles desde `ai_price`.
- Los resolvers se cubren por code-review + e2e (limitación Jest+`@Auth` ESM, ver memoria del proyecto);
  los handlers se testean directo.

Cada test debe FALLAR si se rompe la lógica que cubre (no tautológico) — lo verifica el gate
`judgment-day`.

## Risks

- **Coste de leer todas las filas `ai_usage` del rango**: la ventana de 6 meses acota el `where`
  (`calledAt >= inicio del rango UTC`); a volúmenes esperables (fracciones de céntimo por llamada, uso
  de un único analista) el conteo de filas es bajo. Si el volumen creciera mucho, se puede reducir la
  ventana o introducir un agregado persistido (fuera de alcance ahora; mismo criterio que el N+1
  aceptado de otros listados). El `sum`/`count` excluidos del YAML obligan a la agregación en aplicación
  — es la misma decisión que `BudgetCheckService` ya tomó y aceptó.
- **`costUsd: null` mal contabilizado**: el riesgo es esconder consumo sin tarifa (deshonesto) o
  incluirlo como 0 en la suma (falsa precisión). Mitigado por D3 + tests explícitos de exclusión+conteo.
- **Delta con poca historia**: con < 2 meses de datos el delta es `null` honesto; el riesgo es un
  `+100%`/`0` fabricado. Mitigado por D4 + test.
- **Colores de serie apilada y cambio de tema**: los colores por-serie se hornean en el `option`;
  `AuroraChart` no los reconstruye solo → el wrapper re-lee `--chart-1..5` con su propio MutationObserver
  (calque exacto de `monotonicity-chart`). Vigilar en review que el wrapper reconstruye el `computed` al
  cambiar tema, no solo `AuroraChart`.
- **Presupuesto sin configurar**: si `gapFinder.ai.monthlyBudgetUsd` es null y no hay env, la vista NO
  debe pintar la barra al 100% ni al 0% — D9 lo maneja con «presupuesto no configurado». Riesgo de
  fabricar un ratio; mitigado por derive + test del marcador (activo solo con presupuesto).
- **Edición del selector sin refetch coherente**: si el refetch falla tras una mutation exitosa, la
  vista podría mostrar el coste viejo con el modelo nuevo. Mitigado: el refetch reusa `load()` con su
  estado de error; una mutation exitosa + refetch fallido cae al estado de error del shell (honesto),
  no a una vista inconsistente silenciosa.
- **Modelos disponibles vacíos (`ai_price` sin filas)**: el `select` ofrece solo el modelo actual — no
  se fabrican alternativas. Aceptado y documentado (D6); el operador carga el tarifario primero.
</content>
