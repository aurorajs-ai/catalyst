# add-gap-finder-decisions-watchlist

## Why

El Valuation Gap Finder ya cubre el ciclo de análisis (V1 triaje → V2 lanzar estudio → V3 informe → V4 evolución), pero el ciclo termina hoy en la lectura del informe: **nada escribe los agregados de juicio** (`decision`, `watchlist-item`, `position`, `position-event`) más allá del CRUD generado. Sin la V5 no hay decisión registrada, no hay watchlist viva y no hay posiciones — y sin decisión no hay aprendizaje (el post-mortem de FR-20 y el seguimiento sombra de FR-24, cambio 7, dependen de que cada decisión quede anclada a su estudio con su porqué y su precio).

Esta V5 "Decisiones y watchlist" es el núcleo de juicio del analista: cada informe termina en una de tres salidas (descartar / esperar / entrar), la espera queda vigilada (rango de interés, kill criteria medibles, earnings próximos) y las posiciones abiertas se siguen con P/L latente hasta su cierre con motivo de salida tipificado.

## What Changes

- **Backend — flujo hand-written `judgment` en el BC `gap-finder`** (patrón protocol-flow como `pipeline/`, HR-FLOWS-001):
  - Mutación única `gapFinderRecordDecision` con **composite handler** que despacha por `outcome`: DISCARD escribe 1 agregado (`decision`), WAIT escribe 2 (`decision` + `watchlist-item`), ENTER escribe 3 (`decision` + `position` + `position-event` ENTRY). Escrituras **atómicas** vía transacción Drizzle enhebrada por `handlerMeta.repositoryOptions.transaction` a los handlers generados (que conservan `@ApplySchema` — enforcement de BR-GAPFINDER-001 — y auditing).
  - Mutación `gapFinderClosePosition`: evento EXIT append-only + `position` → CLOSED con `exitReason` (los **6** valores del schema; el mockup muestra 5 — **manda el schema**) y `realizedPnl`/`realizedPnlPct` calculados de entrada→salida. Alpha y benchmarks quedan NULL (cambio 7).
  - Query `gapFinderSurveillanceSnapshot`: evaluación en vivo al cargar la vista — precio live vía `ProfileProvider.getProfile().price` (FMP, la misma fuente del engine en modo live), rango de interés, kill criteria `auto: true` resueltos contra el último `study` de la compañía, P/L latente de posiciones abiertas. Evaluadores puros compartidos con el cron (una sola verdad).
- **Backend — cron diario de vigilancia** (FR-22): scheduler `@Cron` nativo en `@app/gap-finder/shared/services/` (precedentes: `token-retention.service.ts`, `northwind-stock.scheduler.ts`, `sap-event-mesh.scheduler.ts`) que persiste `watchlist_item.status = ALERTED` y sella `triggeredAt` en la entrada de `killCriteria` disparada. **Las alertas nunca auto-ejecutan**: reabren la decisión para juicio humano. Import de `ScheduleModule` (sin `forRoot`, ya registrado en OAuthModule) en `gap-finder.module.ts`.
- **Permisos nuevos**: `gapFinder.judgment.access` (query) y `gapFinder.judgment.create` (mutaciones), sembrados con `roleIds: []` (asignación manual vía panel IAM, convención del proyecto). **Superficie de seguridad nueva → security-review obligatoria.**
- **Frontend — vista V5 "Decisiones y watchlist"** (`/gap-finder/workbench/decisions[/:studyId]`): DecisionFlow (3 tarjetas-botón excluyentes con paneles inline), grid de WatchlistCard (badge En rango/Fuera de rango, barra de rango con marcador de precio, puntos de kill criteria), tabla de posiciones abiertas (P/L latente coloreado, «Cerrar posición» → ExitReasonPicker). Entrada natural: **botón «Decidir» en la cabecera del informe V3** (calque del botón «Evolución»). Item de sidebar «Decisiones y watchlist» (`lucideListChecks`).

## In scope

- Flujo backend `judgment` (record decision + close position + surveillance snapshot) con transaccionalidad, permisos y seed.
- Evaluadores puros: kill-criteria (`auto: true` con `{metric, threshold, direction}`), rango de precio, P/L latente, ventana de earnings (`nextEarnings` manual, N=7 días).
- Cron diario de vigilancia con advisory lock, gate por env y skip honesto ante error de fuente.
- Máquina de estados de watchlist: WAITING →(cron)→ ALERTED; WAITING|ALERTED →(ENTER misma compañía)→ CONVERTED; WAITING|ALERTED →(DISCARD misma compañía o acción manual)→ ARCHIVED.
- Vista V5 completa (5 estados obligatorios, sin-dato como estado de primera clase, es-ES, mono para numérica), cross-link «Decidir» desde V3, navegación e i18n.
- Test e2e de creación de decisión citando BR-GAPFINDER-001 (la regla lo exige explícitamente para el primer flujo hand-written que cree decisiones).

## Out of scope

- **V6 post-mortem y el cron sombra 6/12/24 meses** (cambio 7): `assetReturnPct`, retornos de benchmark y alpha quedan NULL / sin-dato.
- **Cálculo de alpha/benchmarks**: `benchmarkSectorReturnPct`, `benchmarkMarketReturnPct`, `alphaVsSectorPct`, `alphaVsMarketPct` no se calculan aquí.
- **Parciales ADD/TRIM**: v1 = una entrada y una salida por posición (ADR-011 permite la serie completa; la UI y el flujo v1 no la exponen).
- **Auto-detección de earnings**: `nextEarnings` es campo manual del watchlist-item; no se integra calendario de earnings de ninguna fuente.
- **Tabla de crons de n8n**: la vigilancia es un `@Cron` backend-nativo; el PRD dice «un cron» sin asignar ejecutor — no hay enmienda de ADR.

## Program context (multi-change)

| Paso | Cambio | Estado |
| --- | --- | --- |
| Fundación BC + schema | `add-gap-finder-bc` | archivado 2026-07-05 |
| Ingesta, engine, FX, precios históricos, backtest | `add-gap-finder-*` (5 cambios) | archivados 2026-07-05/06 |
| V2 Lanzar estudio (pipeline) | `add-gap-finder-study-pipeline` | archivado 2026-07-11 |
| V3 Informe (verdict header) | `add-gap-finder-report-verdict-header` | archivado 2026-07-10 |
| V4 Evolución del ticker | `add-gap-finder-evolution-view` | archivado 2026-07-10 |
| V1 Bandeja de triaje | `add-gap-finder-triage-view` | archivado 2026-07-12 |
| **V5 Decisiones y watchlist** | **`add-gap-finder-decisions-watchlist`** | **este cambio** |
| V6 Post-mortem + cron sombra | (cambio 7) | posterior |

## Business rules affected

- **BR-GAPFINDER-001 — `mantiene`**: la regla (toda decisión exige `comment` + `priceAtDecision` + `studyId`) se ejercita DIRECTAMENTE por primera vez desde un flujo hand-written: el composite delega en los handlers generados, cuyo `@ApplySchema` sigue siendo el enforcement, y `priceAtDecision` se resuelve server-side desde la fuente live. La sección Tests de la regla exige que «el primer flujo hand-written que cree decisiones deberá traer su test citando esta regla» — este cambio trae ese test. La regla queda INTACTA.
- **BR-GAPFINDER-002 — `mantiene`**: los eventos de posición siguen siendo append-only; el flujo solo CREA eventos (ENTRY al entrar, EXIT al cerrar), nunca los actualiza ni borra.
- **BR-GAPFINDER-004 — `mantiene`**: el estudio es snapshot inmutable; el evaluador de kill criteria LEE el último study de la compañía, jamás lo modifica.
- **BR-GAPFINDER-019 — `mantiene`**: el descarte de una idea (triaje, a nivel de `investment-idea`) sigue siendo distinto del outcome DISCARD de una `decision` (anclada a un `study`); este cambio implementa el segundo sin tocar el primero.

### Nuevas

- BR-GAPFINDER en `gap-finder/decision` — Registrar una decisión es atómico por outcome: WAIT escribe decisión + watchlist-item y ENTER escribe decisión + posición + evento ENTRY en una única transacción; no existen estados intermedios persistidos.
- BR-GAPFINDER en `gap-finder/decision` — Solo se evalúan kill criteria `auto: true` con `{metric, threshold, direction}` completos; la métrica se resuelve contra el último study de la compañía (o el precio live si `metric = price`); un criterio no medible NUNCA produce evaluación fabricada (`auto: false` = seguimiento manual).
- BR-GAPFINDER en `gap-finder/watchlist-item` — La vigilancia nunca auto-ejecuta: un disparo (rango alcanzado, kill criterion medible, earnings próximo) solo transiciona WAITING → ALERTED y reabre la decisión para juicio humano; máquina de estados WAITING → ALERTED → CONVERTED | ARCHIVED sin reversas automáticas.
- BR-GAPFINDER en `gap-finder/position` — Cerrar una posición = evento EXIT append-only + status CLOSED + `realizedPnl`/`realizedPnlPct` calculados de entrada→salida y redondeados a la escala del schema; benchmarks y alpha permanecen NULL hasta el cron sombra (cambio 7).

## Harness rules applicable

- **HR-FLOWS-001 — COMPLY (blocking, `backend/src/@api/**` + `backend/src/@app/**`)**: el flujo `judgment` sigue exactamente la anatomía protocol-flow del precedente `pipeline/`: composite handler único en `@app/gap-finder/judgment/application/` que despacha por `outcome`; resolvers GraphQL slim (parse → `handler.main()` → return) en `@api/gap-finder/judgment/resolvers/`; barrel-and-spread en `gap-finder.module.ts`. Ningún transporte replica el dispatch.
- **HR-MODULES-001 — COMPLY (blocking, `backend/src/@api/**/*.module.ts`)**: sin shadow modules; el flujo y el scheduler se registran en el `gap-finder.module.ts` generado (bloque MANUALLY MAINTAINED documentado en su docblock, como los flujos previos).
- **HR-CODEGEN-001 — COMPLY (blocking)**: las ediciones a ficheros generados (`gap-finder.module.ts`, i18n, navegación workbench) se hacen directamente; `.origin` reconcilia en la próxima regeneración.
- **HR-BARRELS-001 — COMPLY (informational)** y **HR-BARRELS-002 — COMPLY (blocking)**: imports por barrel (`@app/gap-finder/judgment`, `@app/gap-finder/sources`); no se toca `@bridges`.
- **HR-ACL-001 — COMPLY (blocking, content-blocked)**: los tipos GraphQL se consumen del barrel codegen `@api/graphql`; sin `as unknown as`.
- **HR-MODES-001 — COMPLY (informational)**: solution mode — se implementa lo que la V5 pide, sin generalizar (p. ej. ventana de earnings como constante, no key-value; parciales ADD/TRIM fuera).
- **HR-BRIDGES-001 / HR-PORTS-001 — no aplican**: todo el cambio es intra-BC `gap-finder` (el `ProfileProvider` es un port interno del BC, ya existente); no hay wiring cross-BC ni `@aurora` ↔ app.

## Security gate

**FIRES.** El cambio añade superficie nueva: dos mutaciones GraphQL (`gapFinderRecordDecision`, `gapFinderClosePosition`), una query (`gapFinderSurveillanceSnapshot`) y dos permisos (`gapFinder.judgment.access`, `gapFinder.judgment.create`) con wiring `@Auth`. El cron es interno pero sus escrituras pasan por los handlers generados (auditing incluido). Tarea `/security-review` en contexto FRESH materializada en tasks.md ANTES del gate de verificación final.

## Impact

- **Backend**: nuevo `@app/gap-finder/judgment/` (composite + sub-handlers + evaluadores puros + tipos), nuevo `@api/gap-finder/judgment/` (resolvers + graphql), `@app/gap-finder/shared/services/` (scheduler + servicio de vigilancia), edición de `gap-finder.module.ts` (spreads + `ScheduleModule`), seed de permisos, regeneración de tipos `@api/graphql`.
- **Frontend**: nueva feature `workbench/features/decisions/` (página + DecisionFlow + WatchlistCard + tabla de posiciones + ExitReasonPicker + KillCriteriaEditor), botón «Decidir» en `report.page.ts`, ruta + resolver + item de navegación workbench, i18n `gap-finder` (es/en).
- **Datos**: sin cambios de schema (los 4 agregados existen desde `add-gap-finder-bc`); solo escrituras nuevas vía flujo.
- **Tests**: unit (evaluadores, dispatch, matemática de cierre, derives frontend) + e2e acceptance (`backend/test/acceptance/gap-finder/`) citando BR-GAPFINDER-001.
