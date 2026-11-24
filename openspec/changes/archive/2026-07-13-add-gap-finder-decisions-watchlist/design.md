# Design — add-gap-finder-decisions-watchlist

## Context

V5 "Decisiones y watchlist" cierra el ciclo del analista: informe → decisión (descartar / esperar / entrar) → vigilancia de esperas → seguimiento y cierre de posiciones. Los cuatro agregados de juicio existen desde `add-gap-finder-bc` con CRUD generado; NADA los escribe hoy desde un flujo de negocio. Este cambio añade el flujo hand-written `judgment` (escritura), la vigilancia diaria (cron) y la vista V5 (lectura + interacción).

### Fuentes verificadas

- `blueprint/gap-finder/{decision,watchlist-item,position,position-event}.aurora.yaml` — schemas de los 4 agregados (enums, nulabilidad, FKs, decimales).
- `backend/src/@app/gap-finder/pipeline/application/launch-study.handler.ts` + `backend/src/@api/gap-finder/pipeline/` — precedente protocol-flow (composite, resolvers slim, barrel-and-spread, `@Auth('gapFinder.pipeline.*')`, `mapSourceError` 422/503).
- `backend/src/@api/gap-finder/gap-finder.module.ts` — composition root con bloques MANUALLY MAINTAINED por fase; hoy NO importa `ScheduleModule`.
- `backend/src/@app/o-auth/shared/services/token-retention.service.ts` (`@Cron` + `pg_try_advisory_xact_lock`), `backend/src/@app/northwind/shared/services/northwind-stock.scheduler.ts` (scheduler fino + servicio testeable + gate por env), `backend/src/@app/sap-integration/application/consumers/sap-event-mesh.scheduler.ts` (regla: `ScheduleModule.forRoot()` YA registrado en OAuthModule — importar `ScheduleModule` sin `forRoot`).
- `backend/src/@app/gap-finder/sources/infrastructure/ports/profile-provider.port.ts` + `.../adapters/fmp/fmp.adapter.ts` — `getProfile(assetId): Promise<AssetProfile>` con `price?: number` (quote live) y errores tipados (`SourceNotFoundError`, `SourceDownError`, `SourceRateLimitedError`).
- `aurora-core-back` `drizzle-base.repository.ts` — `getConnection(repositoryOptions)` devuelve `repositoryOptions.transaction ?? this.db`: **los repositorios generados aceptan una transacción externa vía `handlerMeta.repositoryOptions.transaction`**.
- `design_handoff_valuation_gap_finder/README.md` §V5 + `capturas/05-v5-decisiones-watchlist.png` — DecisionFlow (3 tarjetas-botón), WatchlistCard grid, tabla de posiciones, ExitReasonPicker, convenciones workbench.
- `frontend/.../workbench/features/{report,evolution,report-selector,triage}/` — calques: botón de cabecera «Evolución» (`report.page.ts:404`), composición de página V4 (shell 5 estados, page owns strings), tabla paginada (`report-selector.page.ts`), actions cell.
- `blueprint/gap-finder/business-rules/decision.md` (BR-GAPFINDER-001, blocking) y catálogo BR/HR completo vía índices.

## Decisions

### D1 — Punto de entrada del DecisionFlow: botón «Decidir» en V3 + ruta V5 con contexto de estudio

El diseño ancla la decisión a «el contexto del informe». Dos rutas:

- `/gap-finder/workbench/decisions` — la vista V5 sin contexto de estudio: DecisionFlow oculto (en su lugar, hint «Abre un informe y pulsa Decidir»), watchlist y posiciones visibles.
- `/gap-finder/workbench/decisions/:studyId` — la misma vista con el DecisionFlow activo, anclado al study de la ruta (resolver carga el study + company, como `studyReportResolver`).

`report.page.ts` gana un botón de cabecera **«Decidir»** junto a «Evolución» (calque exacto de `goToEvolution()`, `report.page.ts:404`): `router.navigate(['/gap-finder/workbench/decisions', study.id])`. Precedente de cross-link: «Estudiar» (V1→V2) y «Evolución» (V3→V4).

Alternativa rechazada: DecisionFlow inline dentro de la página del informe. Rompería la composición del informe (ya denso), duplicaría la watchlist/posiciones en dos vistas y contradice el handoff, que ubica el flujo en la vista V5.

### D2 — Composite handler `RecordDecisionHandler` con transacción Drizzle enhebrada

Anatomía (HR-FLOWS-001, calque de `pipeline/` y del patrón OAuth `issue-token`):

```
@app/gap-finder/judgment/
├── application/
│   ├── record-decision.handler.ts        ← COMPOSITE — dispatch por outcome
│   ├── discard/record-discard.handler.ts ← decision
│   ├── wait/record-wait.handler.ts       ← decision + watchlist-item
│   ├── enter/record-enter.handler.ts     ← decision + position + position-event ENTRY
│   ├── close-position.handler.ts         ← EXIT + CLOSED + realized P/L
│   └── surveillance-snapshot.handler.ts  ← query de evaluación en vivo
├── domain/
│   ├── judgment.types.ts                 ← tipos polimórficos input/response
│   └── evaluators/                       ← funciones PURAS (ver D3)
└── index.ts                              ← barrel: GapFinderJudgmentHandlers

@api/gap-finder/judgment/
├── resolvers/gap-finder-record-decision.resolver.ts     (@Auth('gapFinder.judgment.create'))
├── resolvers/gap-finder-close-position.resolver.ts      (@Auth('gapFinder.judgment.create'))
├── resolvers/gap-finder-surveillance-snapshot.resolver.ts (@Auth('gapFinder.judgment.access'))
├── graphql/gap-finder-judgment.graphql
└── index.ts                              ← barrel: GapFinderJudgmentApiResolvers
```

Registro por barrel-and-spread en el `gap-finder.module.ts` generado (bloque MANUALLY MAINTAINED nuevo, como los de ingestion/engine/pipeline). GraphQL-only (sin controllers REST), como `pipeline/`.

**Dispatch**: `RecordDecisionHandler.main(input, handlerMeta)` valida el input polimórfico (invariantes por outcome: DISCARD exige `discardCategory`; WAIT exige `waitKind` y, si VALUATION, rango low<high; ENTER exige `entryPrice > 0` y `quantity > 0`), resuelve `priceAtDecision` (ver D5), abre `db.transaction` (`@Inject(DRIZZLE_CONNECTION)`) y delega en el sub-handler del outcome pasándole la `tx`.

**Transaccionalidad — el hallazgo clave**: `DrizzleBaseRepository.getConnection()` (core-back) resuelve la conexión como `repositoryOptions.transaction ?? this.db`. Los sub-handlers llaman a los **handlers generados** (`GapFinderCreateDecisionHandler`, `GapFinderCreateWatchlistItemHandler`, `GapFinderCreatePositionHandler`, `GapFinderCreatePositionEventHandler`, `GapFinderUpdateWatchlistItemByIdHandler`) con `handlerMeta.repositoryOptions.transaction = tx`. Resultado: atomicidad real (WAIT = 2 escrituras, ENTER = 3-4) CONSERVANDO `@ApplySchema` (enforcement de BR-GAPFINDER-001), `@EmitEvent` y auditing de los generados. Sin duplicar persistencia, sin saltarse validación.

Trade-off aceptado y documentado: `@EmitEvent` de los handlers generados emite DENTRO del scope transaccional; si la tx hace rollback, los eventos ya se emitieron (eventos fantasma). Mitigación: el composite pre-valida ANTES de abrir la tx todo lo que puede fallar (existencia de study/company, invariantes por outcome, resolución de precio), dejando el rollback como caso excepcional (fallo de infraestructura). Hoy ningún consumidor de eventos `gapFinder.*` tiene efectos irreversibles.

**Side-effects sobre la watchlist (D6)**: dentro de la MISMA tx, ENTER convierte (CONVERTED) cualquier watchlist-item WAITING|ALERTED de la misma compañía; DISCARD lo archiva (ARCHIVED). Lookup por `companyId` + status activo vía handler generado de paginate/get con la tx enhebrada.

Alternativa rechazada: encadenar creates generados desde el frontend (3 mutaciones). Deshonesto ante fallo parcial (decisión sin posición, posición sin evento ENTRY) y reparte la regla de negocio entre cliente y servidor. Rechazada también la escritura directa a repositorios saltándose los handlers: perdería `@ApplySchema` y auditing.

### D3 — Evaluadores puros compartidos entre query y cron

Funciones puras en `@app/gap-finder/judgment/domain/evaluators/` (TDD directo, sin DI):

- `evaluateKillCriteria(criteria, latestStudy, livePrice)` — SOLO entradas `auto: true` con `{metric, threshold, direction}` completos. `metric === 'price'` se resuelve contra `livePrice`; cualquier otra métrica contra el campo homónimo del último `study` de la compañía (p. ej. `netDebtEbitda`). Resultado por criterio: `OK | TRIGGERED | UNMEASURABLE` (métrica ausente en el study o precio live no disponible → UNMEASURABLE, jamás se fabrica evaluación) | `MANUAL` (`auto: false`, punto neutro, nunca se evalúa).
- `evaluatePriceRange(interestPriceLow, interestPriceHigh, livePrice)` — `inRange` + `distancePct` (distancia relativa al borde más cercano); si la decisión WAIT es TIMING (sin rango) o falta el precio live → `null` (sin-dato).
- `computeLatentPnl(entryPrice, quantity, livePrice)` — `latentPnl = (live − entry) × qty`, `latentPnlPct = (live/entry − 1) × 100`; `null` si falta el precio live.
- `computeRealizedPnl(entryPrice, exitPrice, quantity)` — misma matemática, **redondeada a la escala del schema ANTES de persistir** (`realizedPnl` → 2 decimales, `realizedPnlPct` → 4): el handler de decimales del FieldSchema valida los dígitos de `toString()` sin redondear, y un float nativo revienta con "exceeds precision" (gotcha conocido del proyecto).
- `isEarningsNear(nextEarnings, today, windowDays = 7)` — ventana constante `EARNINGS_ALERT_WINDOW_DAYS = 7`. Se consideró la capacidad key-value del BC `tools` (config sin redeploy) y se descartó por YAGNI (HR-MODES-001, solution mode); si la ventana necesita ser operable en runtime, se migra en un cambio posterior.

`SurveillanceSnapshotHandler` (query) y el servicio del cron consumen ESTOS MISMOS evaluadores: la vista y la vigilancia no pueden discrepar. Por eso la evaluación vive en backend y no se duplica en TS de frontend — el frontend solo deriva presentación (días en espera desde `createdAt`, formato es-ES, colores).

**`gapFinderSurveillanceSnapshot`** devuelve: entradas de watchlist activas (WAITING|ALERTED, con `decision` + `company`), posiciones OPEN (con `decision` + `company` + evento ENTRY), y por cada ticker distinto UNA llamada `getProfile` (presupuesto FMP). Error de fuente en un ticker → esa entrada degrada (quote `null`, evaluaciones `null`/UNMEASURABLE, flag `degraded`) sin tumbar la query: sin-dato honesto por fila, banner de degradación en la vista.

### D4 — Cron diario de vigilancia (FR-22): scheduler fino + servicio testeable

Placement según el árbol de decisión de `catalyst-project-structure` («infrastructure-only (cron, retention, background tasks) → `@app/<bc>/shared/services/`, provider-only en el module del BC»):

- `@app/gap-finder/shared/services/gap-finder-surveillance.scheduler.ts` — FINO: `@Cron('0 6 * * *', { name: 'gap-finder-surveillance', timeZone: 'UTC' })`, gate por env (`GAP_FINDER_SURVEILLANCE_ENABLED !== 'false'`; habilitado por defecto — la vigilancia es feature core, apagado silencioso sería deshonesto; se puede desactivar en entornos sin FMP), advisory lock de sesión `pg_try_advisory_lock(553214789)` (id nuevo; precedentes usan 982374871 y 674519283) y delegación total en el servicio. El scheduler no contiene lógica de negocio (precedente northwind: mantiene el servicio unit-testeable ante la limitación ts-jest/ESM de decoradores).
- `@app/gap-finder/shared/services/gap-finder-surveillance.service.ts` — la lógica: carga watchlist-items WAITING (candidatos a transición) y posiciones OPEN; agrupa por ticker de compañía; UNA llamada `getProfile` por ticker distinto y día (presupuesto FMP explícito); evalúa con los evaluadores de D3; escribe:
  - `watchlist_item.status: WAITING → ALERTED` cuando dispara rango, kill criterion medible o earnings próximo. Única transición automática; ALERTED nunca revierte a WAITING solo (la alerta persiste hasta que el humano decide). Vía `GapFinderUpdateWatchlistItemByIdHandler` (conserva `@ApplySchema` + auditing).
  - `decision.killCriteria[i].triggeredAt = now` (ISO) en la entrada disparada, SOLO si estaba ausente (el primer disparo se sella y es idempotente; re-ejecutar el cron no re-sella). Mecánica jsonb: read-modify-write del array completo vía `GapFinderUpdateDecisionByIdHandler` (el jsonb se reemplaza entero; no hay update parcial de jsonb en el CRUD generado y no lo necesitamos).
  - **Nunca auto-ejecuta**: ninguna escritura toca `outcome`, posiciones ni crea nada — solo marca para reabrir el juicio humano (FR-22).
  - **Semántica de fallo honesta**: try/catch POR TICKER; `SourceDownError`/`SourceRateLimitedError`/`SourceNotFoundError` en un ticker → skip de ese ticker sin escrituras (log warn), el resto continúa. Un error de fuente JAMÁS marca ALERTED ni sella triggeredAt.

Wiring: `ScheduleModule` (SIN `forRoot` — ya registrado en OAuthModule; regla documentada en el docblock del scheduler SAP) añadido a `imports` de `gap-finder.module.ts`; scheduler + servicio en `providers` (no exportados). El cron NO está en la tabla de crons de n8n: el PRD dice «un cron» sin asignar ejecutor, la vigilancia es backend-nativa — sin enmienda de ADR.

### D5 — `priceAtDecision` se resuelve server-side; el precio de entrada lo teclea el analista

Dos precios distintos en ENTER, deliberadamente:

- `decision.priceAtDecision` (NOT NULL, BR-GAPFINDER-001): el precio de mercado EN EL MOMENTO de decidir. Lo resuelve el composite server-side vía `ProfileProvider.getProfile().price` en el instante del record — la misma fuente que usa el engine en modo live. A prueba de manipulación y coherente con el seguimiento sombra (FR-24 medirá desde este precio). Si la fuente está caída o no trae `price` → la mutación falla con 503 honesto (mapeo de errores calcado de `LaunchStudyHandler.mapSourceError`): BR-GAPFINDER-001 prohíbe persistir sin precio, y fabricarlo (p. ej. copiar el del informe, que puede tener días) rompería la medición.
- `position-event(ENTRY).price` + `quantity`: lo que el analista realmente pagó — input manual del panel «Entrar» (el fill real puede diferir del precio de mercado).

`benchmarkSector`/`benchmarkMarket` (varchar tickers, ADR-012: fijados en el momento de la decisión): `benchmarkMarket` por defecto `'SPY'` (constante), `benchmarkSector` input opcional del panel (el analista puede teclear p. ej. `XLK`); ambos nullable → sin-dato en el cambio 7 si faltan. No se inventa un mapa sector→ETF (YAGNI).

### D6 — Máquina de estados de watchlist y semántica de cierre

```
WAITING ──(cron: disparo)──────────────→ ALERTED
WAITING|ALERTED ──(ENTER misma company)→ CONVERTED   (terminal)
WAITING|ALERTED ──(DISCARD misma company
                   o acción manual)────→ ARCHIVED    (terminal)
```

- CONVERTED/ARCHIVED son terminales; el cron solo mira WAITING (ALERTED ya está alertado; la vista sigue mostrando su evaluación live).
- La acción manual «Archivar» de la WatchlistCard usa la **mutación update generada** (sin endpoint nuevo, precedente triage-view: el descarte usó la superficie generada).
- **Cerrar posición NO toca la watchlist**: el item ya fue CONVERTED al entrar. `gapFinderClosePosition` valida posición OPEN con evento ENTRY, y en una tx: crea evento EXIT (`eventDate`, `price`, `quantity` = la de entrada, v1 sin parciales), actualiza posición → `status: CLOSED`, `closedAt`, `exitReason` (enum de **6** valores: `THESIS_FULFILLED | KILL_CRITERION | STOP | BETTER_OPPORTUNITY | MISTAKE_ADMITTED | LIQUIDITY_NEED` — el mockup muestra 5, **manda el schema**, la UI renderiza 6), `exitKillCriterion` (texto, solo si `exitReason = KILL_CRITERION`), `realizedPnl`/`realizedPnlPct` (D3, redondeados). `benchmarkSectorReturnPct`, `benchmarkMarketReturnPct`, `alphaVsSectorPct`, `alphaVsMarketPct` quedan NULL — el cron sombra del cambio 7 podrá rellenarlos o quedarán sin-dato.

### D7 — Composición de la vista V5 (calque V4 + tabla calque report-selector)

`frontend/.../workbench/features/decisions/`:

- `decisions.page.ts` — default export, calque de `evolution.page.ts`: `listContainerClass('standalone')`, `provideTranslocoScope('gap-finder')` + `provideIcons`, `WorkbenchPageHeader` (icono `lucideListChecks`, título «Decisiones y watchlist», subtítulo del handoff), `WorkbenchPageShell` con los 5 estados obligatorios (normal/cargando/vacío/error/degradado — degradado cuando el snapshot trae filas `degraded`), `useBreadcrumbs`. **La página posee strings y derives; los hijos son renderers dumb** (Decision 3 de V4). Datos: `gapFinderSurveillanceSnapshot` (composable de data-layer) + study del resolver cuando hay `:studyId`.
- `decision-flow.component.ts` — card XL: cabecera de contexto (ticker mono, fecha informe, veredicto, base, precio live), 3 tarjetas-botón excluyentes (Descartar / Esperar / Entrar — label de Entrar en verde; seleccionada: `background: --muted` + `border: --ring`), panel inline por rama. Confirmar deshabilitado hasta que la rama valide (comment SIEMPRE obligatorio — BR-GAPFINDER-001; Descartar exige categoría; Esperar exige rango válido low<high O motivo de timing; Entrar exige precio>0 y cantidad>0). `ownThesis` opcional. Confirmación → mutación única `gapFinderRecordDecision` → toast + refresh del snapshot.
- `kill-criteria-editor.component.ts` — filas add/remove `{criterion, auto, metric?, threshold?, direction?}` para las ramas Esperar y Entrar («los kill criteria pasan a vigilancia automática»); solo con `auto` activo se piden metric/threshold/direction.
- `interest-range-input.component.ts` — mín–máx del rango de interés (rama Esperar VALUATION).
- `watchlist-card.component.ts` + grid `auto-fit minmax(300px,1fr)` en la página: ticker mono, días en espera (derive desde `createdAt`), badge «En rango» (success) / «Fuera de rango» (muted) / sin-dato, mini-track del rango con marcador de precio (`--primary`) y label mono, fila rango/distancia, `kill-criteria-card.component.ts` (punto verde OK / ámbar TRIGGERED / neutro MANUAL|UNMEASURABLE + texto), acción «Archivar».
- Tabla «Posiciones abiertas» — calque `report-selector.page.ts` (`usePaginatedDataTable` + `au-data-table`) con columnas: ticker, entrada (precio × uds, mono), actual, P/L latente (% weight 600 coloreado success/destructive + absoluto muted, sin-dato si falta quote), kill criteria (dots + resumen), acciones (actions cell calque `report-selector-actions-cell` → «Cerrar posición» abre panel inline con `exit-reason-picker.component.ts` — los 6 motivos — + Confirmar/Cancelar → `gapFinderClosePosition`).
- Numérica en mono/tabular-nums, es-ES con divisa siempre visible (helpers `es-number-format`/`nullable-value` existentes), sin-dato como chip, nunca 0 ni celda vacía.

Navegación: item «Decisiones y watchlist» en `workbench.navigation.ts` entre Informe y Backtesting (orden del mockup), meta de permiso `gapFinder.judgment.access`. Rutas en `workbench.routes.ts`: `decisions` y `decisions/:studyId` (selector-antes-de-detalle, patrón establecido). i18n: claves nuevas en scope `gap-finder` es/en (incluye `NoDecisionsFound`-style empties).

## Test strategy

TDD activo (red → green → refactor) para todo lo hand-written; los ficheros `@aurora-catalyst-generated` quedan excluidos.

- Backend unit — `pnpm --filter aurora-back test -- <fichero>`: evaluadores puros (kill-criteria: auto/manual/unmeasurable/price-metric; rango: dentro/fuera/sin-rango/sin-quote; latent y realized P/L con redondeo a escala), dispatch del composite (outcome→sub-handler, invariantes por outcome, error en outcome desconocido), transaccionalidad (tx enhebrada a los handlers generados; fallo dependiente → rollback), close-position (matemática, EXIT append-only, guardas OPEN/ENTRY), servicio de vigilancia (transición WAITING→ALERTED, sellado idempotente de triggeredAt, skip honesto por ticker, nunca auto-ejecuta). Los handlers se testean DIRECTOS (limitación Jest+`@Auth` ESM: resolvers por code-review + e2e).
- Backend e2e — `backend/test/acceptance/gap-finder/`: `gapFinderRecordDecision` feliz por outcome + rechazo sin comment/priceAtDecision/studyId **citando `@rule BR-GAPFINDER-001`** (la regla exige este test al primer flujo hand-written que cree decisiones); permisos (401/403 sin `gapFinder.judgment.create`).
- Frontend unit — `pnpm --filter aurora-front test -- <fichero>`: gating de Confirmar por rama, derives presentacionales (días en espera, colores P/L, mapeo de estados del shell), ExitReasonPicker con 6 motivos.
- Cada test debe FALLAR si se rompe la lógica que cubre (sin tests tautológicos sobre mocks).

## Risks

- **Eventos fantasma en rollback** (D2): `@EmitEvent` de los generados emite dentro de la tx. Mitigado con pre-validación exhaustiva antes de abrir la tx; aceptado porque hoy ningún consumidor tiene efectos irreversibles. Revisitar si aparece un consumidor con side-effects externos.
- **Presupuesto FMP**: snapshot en cada carga de vista + cron diario = una llamada `getProfile` por ticker activo distinto. Volumen esperado bajo (watchlist personal); si crece, cachear el quote unos minutos en el snapshot handler — fuera de alcance v1, documentado.
- **Read-modify-write del jsonb `killCriteria`**: carrera teórica cron↔analista editando criterios a la vez. Ventana minúscula (cron diario 06:00 UTC), impacto bajo (se pierde un sello que el siguiente run repone). Aceptado; el advisory lock ya excluye crons concurrentes.
- **Deriva mockup↔schema en exitReason**: resuelta explícitamente — manda el schema (6 valores); i18n aporta el label del sexto (`STOP` → «Stop / gestión de riesgo»).
- **Doble registro de `ScheduleModule.forRoot()`**: evitado importando `ScheduleModule` a secas (regla del precedente SAP); vigilar en review que nadie "arregle" el import añadiendo `forRoot`.
