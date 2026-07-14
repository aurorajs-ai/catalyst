# add-gap-finder-postmortem-review

## Why

El Valuation Gap Finder ya cubre el ciclo completo hasta el juicio: triaje (V1) → lanzar estudio (V2) → informe (V3) → evolución (V4) → decisión y watchlist (V5). La V5 dejó anclada CADA decisión a su estudio, su porqué y su `priceAtDecision`, pero **nada mide todavía qué pasó DESPUÉS de decidir**: `decision-review` existe como agregado con CRUD generado y sin escritor, sus filas están vacías, y el dashboard V9 muestra el hit-rate como «— sin dato» porque su fuente (el post-mortem) aún no computa.

Esta V6 «Post-mortem» es el **segundo espejo del sistema** (PRD §6b): igual que el backtest valida el baremo, el post-mortem valida al analista con datos reales. Cierra el gap G4 (FR-24/FR-25): un seguimiento sombra que registra, para TODA decisión —incluidos los descartes y las posiciones ya cerradas—, el retorno real del activo a 6/12/24 meses desde el precio al decidir, y una vista honesta (no complaciente) que muestra el coste de omisión de los descartes, la eficacia de las esperas, el P/L de las posiciones y el hit-rate por cubo del baremo.

## What Changes

- **Backend — cron sombra semanal (`shadow-review-cron`, FR-24)**: scheduler `@Cron` backend-nativo en `@app/gap-finder/shared/services/` (calque exacto de `gap-finder-surveillance.{scheduler,service}.ts` de V5: gate por env, advisory lock de sesión con id distinto, skip honesto por ticker). Por ejecución, para cada decisión y cada horizonte {6, 12, 24} que **acaba de madurar dentro de la ventana de tolerancia**, escribe una fila `decision-review` vía el handler generado `GapFinderCreateDecisionReview` (conserva `@ApplySchema` + auditing) con el retorno REAL del activo desde `priceAtDecision` hasta el precio live en la medición. Idempotente por el índice único `(decisionId, horizonMonths)`: una fila ya escrita no se recomputa.
- **Backend — query de analítica de post-mortem (`postmortem-analytics`, FR-25)**: query GraphQL `gapFinderPostMortem` (protegida con `@Auth('gapFinder.judgment.access')` — **se reutiliza** el permiso de V5, misma superficie de datos) que agrega server-side, con funciones puras y matemática única: coste de omisión de los descartes por categoría (`decision.discardCategory` × `assetReturnPct` a 12m), eficacia de las esperas (derivada del ciclo de vida del watchlist-item), P/L de posiciones cerradas por `exitReason`, retorno post-venta (¿vendiste pronto?) y hit-rate por cubo del baremo (`study.verdict` × retorno sombra). El **alfa dual y los retornos de benchmark viajan siempre como `null` → «— sin dato»**: no existe fuente de índices Total-Return que los haga honestos.
- **Frontend — vista V6 «Post-mortem» (`postmortem-view`)** (`/gap-finder/workbench/postmortem`): pantalla «espejo del analista» bajo el workbench con `OmissionCostCard` (barras de retorno post-descarte por categoría), tarjeta de eficacia de esperas, tarjeta de P/L + `AlphaBadge` («— sin dato» hasta que existan benchmarks), retorno post-venta y resumen de hit-rate por cubo. Entrada de navegación gateada por `gapFinder.judgment.access` (icono `lucideTelescope`), es-ES, `sin-dato` de primera clase, paridad i18n es/en. Enciende además el hit-rate del dashboard V9 (que hoy es «— sin dato» por diseño).

## Capabilities

### New Capabilities

- `shadow-review-cron`: cron sombra semanal backend-nativo que computa filas `decision-review` para horizontes 6/12/24m madurados, con retorno real desde `priceAtDecision`, benchmarks/alfa en `null`, idempotencia por clave natural y skip honesto por fuente caída.
- `postmortem-analytics`: query GraphQL `gapFinderPostMortem` que agrega las métricas del post-mortem (coste de omisión por categoría, eficacia de esperas, P/L y alfa dual —sin-dato—, retorno post-venta, hit-rate por cubo del baremo) con derivación honesta y compartida.
- `postmortem-view`: vista de workbench V6 «espejo del analista» (OmissionCostCard, AlphaBadge sin-dato, resumen de hit-rate, eficacia de esperas) con navegación gateada, es-ES y paridad i18n.

### Modified Capabilities

<!-- Ninguna capacidad existente cambia sus REQUISITOS. El dashboard V9 consume la nueva fuente sin cambiar su contrato: su hit-rate deja de ser «— sin dato» de forma natural, no es un cambio de requisito. -->

## In scope

- Cron sombra semanal (`@Cron`, advisory lock de sesión id nuevo, gate por env `GAP_FINDER_SHADOW_REVIEW_ENABLED`, skip honesto por ticker) que escribe `decision-review` vía handler generado.
- Ventana de tolerancia de maduración: solo se computa un horizonte cuyo vencimiento (`createdAt + horizonMonths`) cae dentro de `[vencimiento, vencimiento + tolerancia]`; el precio live en ese momento ES el precio del horizonte.
- Cobertura universal: TODA decisión (DISCARD, WAIT, ENTER; posición abierta o cerrada) entra en seguimiento sombra desde `priceAtDecision`.
- Query `gapFinderPostMortem` con agregación server-side y matemática honesta (redondeo a la escala del schema antes de exponer; `null`/sin-dato nunca fabricado).
- Vista V6 completa (cards del handoff, estados obligatorios, sin-dato de primera clase, es-ES, i18n es/en), navegación gateada por `gapFinder.judgment.access`.
- Tests: unit (funciones puras de horizonte/retorno/agregación), servicio del cron (ventana, idempotencia, cobertura universal, skip honesto), e2e de la query citando las reglas nuevas.

## Out of scope

- **Fuentes de índices Total-Return (TR) para benchmarks**: `sectorReturnPct`, `marketReturnPct`, `alphaVsSectorPct`, `alphaVsMarketPct` (en `decision-review`) y `benchmarkSectorReturnPct`/`benchmarkMarketReturnPct`/`alphaVs*Pct` (en `position`) quedan **NULL / sin-dato**. Calcular el alfa real necesita una fuente TR-index (SPY/ETF con dividendos reinvertidos, EUR) que no tenemos.
- **Backfill de precios históricos a fecha arbitraria**: no se rellena un horizonte que maduró hace meses (antes de que este cron existiese o fuera de la ventana). El precio live de HOY no es el precio de aquel horizonte; se deja como sin-dato permanente en lugar de fabricarlo.
- **`rangeReached` persistido en `decision-review`**: v1 no lo escribe (una sola muestra al horizonte no prueba que el precio tocara el rango intra-ventana). La eficacia de esperas se deriva en la query del ciclo de vida del watchlist-item (el observador continuo diario de V5), no de una muestra puntual.
- **Coste de omisión de ideas de triaje (`investment-idea`)**: las ideas descartadas (V1) no tienen precio al descartar ni FK a company; medir su retorno post-descarte necesitaría precios históricos por ticker (fuera de alcance). El coste de omisión de esta V6 se mide sobre **descartes a nivel de `decision`** (que sí tienen `priceAtDecision` → `decision-review`).
- **Recompute administrativo de reviews**: la corrección de una fila (borrar + recrear, D6 del schema) no se automatiza; queda como operación manual.

## Program context (multi-change)

| Paso | Cambio | Estado |
| --- | --- | --- |
| Fundación BC + ingesta/engine/FX/precios/backtest | `add-gap-finder-*` (6 cambios) | archivados 2026-07-05/06 |
| V2 Lanzar estudio (pipeline) | `add-gap-finder-study-pipeline` | archivado 2026-07-11 |
| V3 Informe (verdict header) | `add-gap-finder-report-verdict-header` | archivado 2026-07-10 |
| V4 Evolución del ticker | `add-gap-finder-evolution-view` | archivado 2026-07-10 |
| V1 Bandeja de triaje | `add-gap-finder-triage-view` | archivado 2026-07-12 |
| V5 Decisiones y watchlist | `add-gap-finder-decisions-watchlist` | archivado 2026-07-13 |
| **V6 Post-mortem + cron sombra** | **`add-gap-finder-postmortem-review`** | **este cambio** |

## Business rules affected

- **BR-GAPFINDER-001 — `mantiene`**: toda decisión sigue anclada a `study` + `comment` + `priceAtDecision`. Esta V6 **consume** `priceAtDecision` como base del seguimiento sombra (FR-24), no la modifica; la regla queda intacta.
- **BR-GAPFINDER-019 — `mantiene`**: el descarte de una **idea** de triaje (a nivel de `investment-idea`, sin precio ni FK a company) se conserva como insumo del post-mortem pero NO se mide aquí. Esta V6 mide el coste de omisión de los descartes a nivel de **`decision`** (con `priceAtDecision`); la distinción idea↔decisión se respeta, la regla no se toca.
- **BR-GAPFINDER-021 — `mantiene`**: el registro atómico de decisiones por outcome no cambia; el cron sombra solo LEE decisiones y ESCRIBE `decision-review` (agregado distinto).
- **BR-GAPFINDER-023 — `mantiene`**: la vigilancia nunca auto-ejecuta. El cron sombra tampoco: no toca `outcome`, ni watchlist, ni posiciones — solo escribe filas de medición append-only. La eficacia de esperas se DERIVA del ciclo de vida del watchlist-item que fija V5, sin alterarlo.
- **BR-GAPFINDER-024 — `mantiene`**: el cierre de posición y su `realizedPnl`/`realizedPnlPct` no cambian; los campos de benchmark/alfa de `position` **siguen NULL** (esta V6 no dispone de fuente TR para rellenarlos). La query de post-mortem LEE `realizedPnl` para agregar, no reescribe el cierre.

### Nuevas

- BR-GAPFINDER en `gap-finder/decision-review` — Honestidad e idempotencia del seguimiento sombra: una fila `decision-review` se computa SOLO cuando un horizonte (6/12/24m) ha madurado dentro de la ventana de tolerancia, con el retorno REAL del activo desde `priceAtDecision` hasta el precio live en la medición; benchmarks y alfa quedan NULL (sin-dato) mientras no exista fuente TR; un horizonte no alcanzado o un precio que la fuente no puede dar produce NINGUNA fila (nunca un retorno fabricado); el índice único `(decisionId, horizonMonths)` hace la escritura once/idempotente (serie append-only, D6 del schema).
- BR-GAPFINDER en `gap-finder/decision-review` — Cobertura universal del seguimiento sombra: TODA decisión (DISCARD, WAIT, ENTER; posición abierta o cerrada) entra en seguimiento sombra desde `priceAtDecision` (FR-24); el coste de omisión de los descartes se mide sobre retornos reales de decisión y el retorno post-venta compara el resultado realizado contra el retorno sombra al horizonte.

## Harness rules applicable

- **HR-FLOWS-001 — COMPLY (blocking, `backend/src/@api/**` + `backend/src/@app/**`)**: la query `gapFinderPostMortem` sigue la anatomía protocol-flow del precedente `judgment/` (V5): handler compuesto en `@app/gap-finder/judgment/application/` (o sub-área `postmortem/`), resolver GraphQL slim (`parse → handler.main() → return`) en `@api/gap-finder/judgment/resolvers/`, barrel-and-spread en `gap-finder.module.ts`. El cron va en `@app/gap-finder/shared/services/` (infraestructura, provider-only), igual que la vigilancia de V5.
- **HR-MODULES-001 — COMPLY (blocking, `backend/src/@api/**/*.module.ts`)**: sin shadow modules; scheduler + servicio + resolver se registran en el `gap-finder.module.ts` generado (bloques MANUALLY MAINTAINED existentes).
- **HR-CODEGEN-001 — COMPLY (blocking)**: las ediciones a ficheros generados (`gap-finder.module.ts`, i18n, navegación workbench) se hacen directamente; `.origin` reconcilia en la próxima regeneración.
- **HR-BARRELS-001 — COMPLY (informational)** y **HR-BARRELS-002 — COMPLY (blocking)**: imports por barrel (`@app/gap-finder/judgment`, `@app/gap-finder/sources`, `@app/gap-finder/decision-review`); no se toca `@bridges`.
- **HR-ACL-001 — COMPLY (blocking, content-blocked)**: los tipos GraphQL se consumen del barrel codegen `@api/graphql`; sin `as unknown as`.
- **HR-MODES-001 — COMPLY (informational)**: solution mode — se implementa lo que la V6 pide, sin generalizar (ventana de tolerancia como constante, no key-value; sin fabricar benchmarks).
- **HR-BRIDGES-001 / HR-PORTS-001 — no aplican**: todo el cambio es intra-BC `gap-finder`; el `ProfileProvider` es un port interno ya existente; no hay wiring cross-BC.

## Security gate

**FIRES.** El cambio añade superficie GraphQL nueva (query `gapFinderPostMortem`) y un cron backend-nativo que escribe vía handlers generados (auditing incluido). La query reutiliza el permiso existente `gapFinder.judgment.access` (misma superficie de datos que V5 — decisiones y su seguimiento; no se crea permiso nuevo, justificado en design D8). Tarea `/security-review` en contexto FRESH materializada en `tasks.md` ANTES del gate de verificación final.

## Impact

- **Backend**: nuevo `@app/gap-finder/shared/services/gap-finder-shadow-review.{scheduler,service}.ts` (cron), nueva query en `@app/gap-finder/judgment/application/post-mortem.handler.ts` + funciones puras en `domain/evaluators/` (horizonte, retorno, agregación), nuevo resolver `@api/gap-finder/judgment/resolvers/gap-finder-post-mortem.resolver.ts` + SDL en `gap-finder-judgment.graphql`, edición de `gap-finder.module.ts` (spread del resolver + providers del cron), regeneración de tipos `@api/graphql`.
- **Frontend**: nueva feature `workbench/features/postmortem/` (página + OmissionCostCard + AlphaBadge + hit-rate summary + wait-efficacy card), data-access (`postmortem.graphql.ts`), ruta + item de navegación workbench, i18n `gap-finder` (es/en). El dashboard V9 enciende su hit-rate consumiendo la nueva fuente.
- **Datos**: sin cambios de schema (el agregado `decision-review` existe desde `add-gap-finder-bc`); solo escrituras nuevas del cron.
- **Tests**: unit (funciones puras + servicio del cron + derives frontend) + e2e acceptance (`backend/test/acceptance/gap-finder/`) citando las reglas nuevas de honestidad/cobertura.
