# add-gap-finder-ai-costs-view

## Why

La Fase 4A (`add-gap-finder-ai-layer`, archivada 2026-07-15) construyó la capa de IA real: el
middleware `BudgetedLlmProviderService` registra `ai_usage` en cada llamada, el tarifario `ai_price`
calcula el coste, `ai_task_config` mapea cada tarea a su proveedor/modelo, y el presupuesto mensual
vive en el key-value `gapFinder.ai.monthlyBudgetUsd`. Pero **ese consumo es hoy invisible**: no hay
ninguna ventana que muestre cuánto se está gastando, en qué tareas/proveedores, si el presupuesto se
está agotando, ni una forma de re-enrutar una tarea a un modelo más barato sin abrir el panel de
CRUDs crudo. La V7 «Costes de IA» se difirió a propósito hasta que existieran datos reales que
mostrar (para no entregar un cascarón vacío permanente). Ahora existen. Este cambio —Fase 4B— es esa
vista, y **cierra el programa Valuation Gap Finder en 9/9 vistas**.

## What Changes

- **Backend — query de agregación `gapFinderAiCosts` (`ai-costs-analytics`, FR-28)**: query GraphQL
  de solo lectura (protegida con `@Auth('gapFinder.aiCosts.access')` — permiso NUEVO) que agrega
  **server-side**, calcando la anatomía de `gapFinderSystemHealth`/`gapFinderPostMortem` (handler
  compuesto `@Injectable` que lee vía los `Get*Handler` generados con `where` acotado, `Promise.all`,
  SDL hand-written, resolver fino, barrel-and-spread en `gap-finder.module.ts`): (a) el gasto del mes
  en curso y el presupuesto **reutilizando `BudgetCheckService`** (única fuente de verdad del
  month-to-date, límites de mes UTC idénticos al hard cap); (b) las **barras apiladas mensuales por
  proveedor** — coste sumado por (mes UTC de `calledAt`, `provider`) sobre los últimos N meses; (c) el
  **coste medio por estudio** (gasto priced del mes / nº de `studyRunId` distintos del mes) y su
  **delta vs mes anterior**; (d) el **desglose por tarea** — cada `ai_task_config` con su coste
  mensual, coste unitario (coste/llamadas) y su `provider`/`model` actual, más los modelos disponibles
  derivados de `ai_price`. Toda suma de coste **excluye e informa** las filas con `costUsd: null` (BR-029:
  honestidad del coste — la vista SUPERFICIA el consumo sin tarifa, no lo esconde).
- **Backend — sin nuevos productores ni schema**: la capa 4A ya escribe todos los datos. Esta vista
  solo LEE. `ai_usage` excluye `sum`/`count` en su YAML (append-only), así que todos los agregados se
  computan en el handler en código de aplicación (exactamente como `BudgetCheckService.computeMonthToDate`).
- **Backend — permiso nuevo de lectura `gapFinder.aiCosts.access`** (query/vista), seedeado
  `roleIds: []` en una región MANUALLY MAINTAINED de `gap-finder.seed.ts`, calcando `gapFinder.health.*`.
  La EDICIÓN de la tarea (el selector) reutiliza la mutation CRUD generada
  `gapFinderUpdateAiTaskConfigById` bajo su permiso ya existente `gapFinder.aiTaskConfig.update` — no
  se crea permiso de escritura nuevo.
- **Frontend — vista V7 «Costes de IA» (`ai-costs-view`)** (`/gap-finder/workbench/ai-costs`): fila de
  3 stats S (gasto del mes «de X € presupuestados»; coste medio por estudio + delta vs mes anterior;
  presupuesto con `hlm-progress` + **marcador de umbral al 80%** —línea ámbar— y campana de aviso), y
  fila `1.3fr 1fr` con las **barras apiladas mensuales por proveedor** (ECharts, calque de
  `price-evolution-chart`, `--chart-1..5`, leyenda arriba, tooltip €) + el **selector tarea→modelo**.
  `WorkbenchPageShell` con los 5 estados obligatorios; con cero filas `ai_usage` (capa inerte hasta que
  el operador la active) TODOS los widgets muestran estados honestos de vacío/«sin dato» (estados
  REALES, no un cascarón permanente). Navegación gateada por `gapFinder.aiCosts.access`, tokens
  semánticos, `formatEsNumber` es-ES, `NullableValue` de primera clase, paridad i18n es/en.
- **Frontend — componente de vista `task-model-selector` (`task-model-selector`, FR-27)**: por cada
  `ai_task_config` renderiza su coste mensual + unitario mono y un `select` de modelo editable; al
  cambiarlo, dispara la mutation generada `gapFinderUpdateAiTaskConfigById` y **refetch** de la query
  (no optimista: una config que no persistió no debe verse aplicada), con la nota «el cambio aplica a
  los estudios siguientes». Es la UI directa de FR-27 (mapa tarea→provider/model editable sin redeploy).

## Capabilities

### New Capabilities

- `ai-costs-analytics`: la agregación server-side del consumo de IA — la query `gapFinderAiCosts`
  (gasto del mes + presupuesto vía `BudgetCheckService`, barras mensuales por proveedor, coste medio
  por estudio + delta mes-a-mes, desglose por tarea con provider/model y modelos disponibles), con
  bucketing por mes UTC consistente con el hard cap, honestidad del coste sin tarifa (`costUsd: null`
  excluido de las sumas pero contabilizado y superficiado), y el permiso de lectura nuevo
  `gapFinder.aiCosts.access`.
- `ai-costs-view`: la vista de workbench V7 «Costes de IA» — la fila de 3 stats (gasto/presupuesto con
  marcador de umbral 80%, coste medio por estudio + delta), la gráfica de barras apiladas mensuales por
  proveedor (ECharts calcando `price-evolution-chart`, tokens `--chart-1..5` resueltos en runtime), los
  5 estados obligatorios con vacío/«sin dato» honestos sobre datos que PUEDEN existir, la navegación
  gateada y la ruta `ai-costs`.
- `task-model-selector`: el selector editable tarea→proveedor/modelo (FR-27) — por tarea su coste
  mensual + unitario y un `select` de modelo que persiste vía la mutation CRUD generada
  `gapFinderUpdateAiTaskConfigById` (permiso `gapFinder.aiTaskConfig.update`) con refetch (no optimista)
  y la semántica «aplica a los estudios siguientes».

### Modified Capabilities

<!-- Ninguna capacidad existente cambia sus REQUISITOS. La capa de IA (BR-GAPFINDER-029/030) no se
     modifica: esta vista la LEE. El módulo generado ai-task-config expone ya su mutation updateById;
     el selector la consume sin cambiar su contrato. -->

## In scope

- Query `gapFinderAiCosts` (agregación server-side, matemática honesta, `costUsd: null` excluido de
  sumas pero superficiado como «N llamadas sin tarifa»): gasto del mes + presupuesto (vía
  `BudgetCheckService`), barras mensuales por `(mes UTC, provider)` sobre los últimos N meses, coste
  medio por estudio (gasto priced / `studyRunId` distintos del mes) + delta vs mes anterior, desglose
  por tarea (`ai_task_config` × agregación de `ai_usage` por `task`) con provider/model actual y
  modelos disponibles derivados de `ai_price`.
- Permiso nuevo `gapFinder.aiCosts.access` (`roleIds: []`, región MANUALLY MAINTAINED).
- Vista V7 completa: fila de 3 stats (marcador de umbral 80% como constante presentacional +
  campana), fila `1.3fr 1fr` con barras apiladas por proveedor (ECharts) + `task-model-selector`,
  los 5 estados obligatorios, `formatEsNumber`, `NullableValue`, tokens semánticos, i18n es/en.
- `task-model-selector`: edición de `ai_task_config.provider`/`model` vía la mutation generada
  `gapFinderUpdateAiTaskConfigById` + refetch (no optimista); modelos disponibles desde `ai_price`.
- Navegación: item «Costes IA» en `workbench.navigation.ts` (antes de «Salud», orden del prototipo),
  icono `lucideCoins` registrado, ruta `ai-costs` en `workbench.routes.ts`, cableado de `[healthUrl]`.
- Tests: unit (agregadores puros de la query —bucketing mensual UTC, delta con <2 meses de datos,
  media por estudio, exclusión+conteo de unpriced—, derives frontend, flujo del selector), e2e de la
  query citando BR-GAPFINDER-029.

## Out of scope

- **Edición del presupuesto desde la vista**: el handoff §V7 muestra el presupuesto en modo
  DISPLAY-only (con marcador de umbral). Editarlo sigue viviendo en el panel de administración de
  key-value de `tools` (`gapFinder.ai.monthlyBudgetUsd`), que ya es runtime-editable sin redeploy — el
  espíritu «sin redeploy» de FR-27 se honra ahí, y FR-27 se refiere al mapa TAREA→provider/model (que
  SÍ se edita aquí, vía el selector), no al presupuesto. Añadir un widget de edición de presupuesto es
  alcance que el handoff no pide.
- **Alertas Telegram del umbral (FR-37)**: el umbral al 80% es un **marcador visual + campana** en la
  vista, sin disparar avisos. Telegram/n8n es transporte a nivel de infraestructura, fuera de Catalyst
  por NFR-05 (precedente de todo el programa: V8 excluyó las alertas por la misma razón).
- **Subgrupo «Maestros» de CRUDs crudos en la navegación generada**: agrupar los CRUDs `ai-usage`,
  `ai-task-config`, `ai-price` (y demás) bajo un subgrupo en la `gap-finder.navigation.ts` GENERADA es
  una petición antigua del usuario que toca navegación generada y depende de si el shell de navegación
  soporta subgrupos anidados — trabajo de CLI/generador, no de esta vista. **Diferido honestamente** a
  un cambio propio de framework mode; esta V7 no lo incluye para no acoplar una vista de solución a una
  mejora del generador.
- **Registro/versionado de prompts (`promptVersion`)**: `ai_usage.promptVersion` existe pero
  correlacionar coste/calidad por versión de prompt es una superficie analítica propia; fuera de esta
  vista de costes.
- **Widget de dashboard Catalyst de FR-28**: FR-28 menciona «widget Catalyst». La VISTA V7 satisface
  el requisito de visibilidad del gasto mensual en v1; publicar además un widget embebible en el
  dashboard (`defineStatWidget`/`Chart`) se difiere — la vista es el entregable, el widget es una
  reutilización posterior opcional.
- **Series históricas nuevas / tabla de agregados**: no se persiste ningún agregado; todo se computa
  al vuelo desde `ai_usage` (append-only). Sin nuevo schema, sin migración.
- **Cambio de la capa 4A**: el middleware, el hard cap, el tarifario y la contabilidad no se tocan.
  Esta vista es un consumidor de solo lectura de lo que 4A produce.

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
| V8 Salud del sistema | `add-gap-finder-system-health` | archivado 2026-07-15 |
| Fase 4A · capa de IA (middleware/budget/accounting) | `add-gap-finder-ai-layer` | archivado 2026-07-15 |
| **Fase 4B · V7 Costes de IA (vista sobre datos reales)** | **`add-gap-finder-ai-costs-view`** | **este cambio — cierra el programa 9/9** |

## Business rules affected

- **BR-GAPFINDER-029 — `mantiene`**: la contabilidad obligatoria del middleware de IA (`ai_usage`,
  `costUsd` null honesto) NO cambia su semántica. Esta V7 la **LEE** y honra su invariante de
  honestidad más importante en la capa de presentación: una fila con `costUsd: null` (consumo sin
  tarifa vigente) se **excluye de las sumas de gasto** (igual que hace el propio `BudgetCheckService`)
  pero se **contabiliza y superficia** como «N llamadas sin tarifa» — la vista nunca fabrica un coste
  ni esconde el consumo no tarificado. Es exactamente la honestidad que la regla persigue, aplicada a
  la vista.
- **BR-GAPFINDER-030 — no afectada**: el consumidor piloto (`peer-curation`) que ejercita el
  middleware no se toca; se menciona solo por completitud del contexto de la capa 4A.

<!-- NO se declaran reglas NUEVAS. Esta es una vista de solo lectura: la edición del selector usa la
     mutation CRUD generada de ai-task-config sin introducir una invariante de dominio nueva (el mapa
     tarea→provider/model ya era editable en runtime por diseño de 4A, FR-27; "aplica a los estudios
     siguientes" es la semántica que BudgetedLlmProviderService ya tiene al resolver la config por
     llamada, no una regla nueva). Declararlo honestamente evita inflar el catálogo. -->

## Harness rules applicable

- **HR-FLOWS-001 — COMPLY (blocking, `backend/src/@api/**` + `backend/src/@app/**`)**: la query
  `gapFinderAiCosts` sigue la anatomía protocol-flow del precedente `system-health`/`judgment`: handler
  compuesto `@Injectable` en `@app/gap-finder/ai-costs/application/`, agregadores puros en
  `@app/gap-finder/ai-costs/domain/`, resolver GraphQL fino (`parse → handler.main() → map → return`)
  en `@api/gap-finder/ai-costs/resolvers/`, SDL hand-written en `@api/gap-finder/ai-costs/graphql/`,
  barrel-and-spread en `gap-finder.module.ts`.
- **HR-MODULES-001 — COMPLY (blocking, `backend/src/@api/**/*.module.ts`)**: sin shadow modules; el
  handler + resolver se registran por spread en el `gap-finder.module.ts` generado (bloques MANUALLY
  MAINTAINED existentes). El selector consume la mutation CRUD del módulo `ai-task-config` YA generado,
  sin duplicarlo.
- **HR-CODEGEN-001 — COMPLY (blocking)**: no hay cambio de YAML ni regeneración de agregados. Las
  ediciones a ficheros generados (`gap-finder.seed.ts` para el permiso, i18n, navegación workbench) se
  hacen directamente y `.origin` reconcilia en la próxima regeneración.
- **HR-BARRELS-001 — COMPLY (informational)** y **HR-BARRELS-002 — COMPLY (blocking)**: imports por
  barrel (`@app/gap-finder/ai-usage`, `@app/gap-finder/ai-task-config`, `@app/gap-finder/ai-price`,
  `@app/gap-finder/ai`); el port `TOOLS_KEY_VALUE_CONFIG` (que consume `BudgetCheckService`) desde
  `@bridges/tools/key-value/ports`.
- **HR-ACL-001 — COMPLY (blocking, content-blocked)**: los tipos GraphQL de la respuesta y el input
  `GapFinderUpdateAiTaskConfigByIdInput` se consumen del barrel codegen `@api/graphql`; sin
  `as unknown as`.
- **HR-MODES-001 — COMPLY (informational)**: solution mode — se implementa lo que la V7 pide, sin
  generalizar (umbral 80% como constante presentacional, ventana de N meses como constante, sin
  fabricar métricas que el handoff no muestra, sin tocar el generador para el subgrupo «Maestros»).
- **HR-BRIDGES-001 / HR-PORTS-001 — aplican al consumo de `tools`**: el acceso al presupuesto es
  cross-BC vía el port ya registrado globalmente (`TOOLS_KEY_VALUE_CONFIG` vía `BridgesModule`), y se
  hace a través de `BudgetCheckService` (que ya lo encapsula) — no se inyecta el servicio de `tools`
  directamente. El resto es intra-BC `gap-finder`.

## Security gate

**FIRES.** El cambio añade superficie GraphQL nueva (query `gapFinderAiCosts`) con un permiso nuevo de
lectura (`gapFinder.aiCosts.access`), y el frontend dispara desde la vista una superficie de ESCRITURA
(la mutation generada `gapFinderUpdateAiTaskConfigById`, permiso `gapFinder.aiTaskConfig.update`) que
re-enruta qué proveedor/modelo sirve una tarea de IA — un cambio de config con impacto operativo y de
coste. El security-review en contexto FRESH debe cubrir: (1) que la query no filtre datos de coste sin
el permiso; (2) que la edición de `ai_task_config` esté correctamente gateada por su permiso de
escritura y no sea explotable desde la vista de solo-lectura; (3) que la agregación no exponga datos de
otros scopes. Tarea `/security-review` materializada en `tasks.md` ANTES del gate de verificación final.

## Impact

- **Backend**:
  - Nueva área `@app/gap-finder/ai-costs/` (application: `ai-costs.handler.ts` + `index.ts`; domain:
    agregadores puros de bucketing mensual/delta/media/unpriced + `index.ts`; `index.ts` raíz).
  - Nueva área `@api/gap-finder/ai-costs/` (graphql: SDL hand-written `gap-finder-ai-costs.graphql`;
    resolvers: `gap-finder-ai-costs.resolver.ts` fino con `@Auth('gapFinder.aiCosts.access')`;
    `index.ts` con la barra de resolvers).
  - `gap-finder.module.ts`: spread del handler + resolver en los bloques MANUALLY MAINTAINED;
    regeneración de tipos `@api/graphql` para el SDL nuevo.
  - `gap-finder.seed.ts`: región MANUALLY MAINTAINED con `gapFinder.aiCosts.access` (`roleIds: []`,
    UUID fijo), calcando `gapFinder.health.*`.
  - Reutiliza `BudgetCheckService` (`@app/gap-finder/ai`) y los `Get*Handler` generados de
    `ai-usage`/`ai-task-config`/`ai-price`. Sin schema nuevo, sin migración, sin nuevos crons.
- **Frontend**: nueva feature `workbench/features/ai-costs/` (página + fila de stats + gráfica de
  barras apiladas + `task-model-selector`), nuevo componente de UI en `workbench/ui/`
  (`ai-cost-stacked-bars` ECharts + `task-model-selector`), data-access (`ai-costs.graphql.ts` con la
  query + la mutation generada de ai-task-config), ruta `ai-costs` + item de navegación workbench
  gateado por `gapFinder.aiCosts.access`, `[healthUrl]` cableado, i18n `gap-finder` (es/en).
- **Datos**: ninguno nuevo — solo lectura de `ai_usage`/`ai_task_config`/`ai_price` y del key-value
  `gapFinder.ai.monthlyBudgetUsd`. La única escritura es la edición puntual de `ai_task_config` por el
  operador vía el selector (mutation CRUD ya existente).
- **Tests**: unit (agregadores de la query + derives frontend + flujo del selector) + e2e acceptance
  (`backend/test/acceptance/gap-finder/`) citando BR-GAPFINDER-029 (honestidad del coste `null`).
</content>
</invoke>
