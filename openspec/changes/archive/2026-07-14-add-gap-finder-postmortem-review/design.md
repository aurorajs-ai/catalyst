# Design — add-gap-finder-postmortem-review

## Context

V6 «Post-mortem» es la última vista del núcleo de juicio (G4). V5 dejó el agregado `decision-review` con CRUD generado y sin escritor; sus notas de schema dicen que el cron es «fase posterior» = ahora. Este cambio añade tres piezas: (1) el **cron sombra semanal** que puebla `decision-review` con el retorno real desde `priceAtDecision`; (2) la **query de analítica** `gapFinderPostMortem` que agrega el post-mortem honestamente; (3) la **vista V6** «espejo del analista». No hay cambios de schema: los agregados (`decision`, `decision-review`, `position`, `position-event`, `investment-idea`, `study`) existen desde `add-gap-finder-bc`.

El principio rector es el mismo del PRD (§2.3, §6b) y de las decisiones bloqueadas: **nunca fabricar**. Un horizonte no alcanzado, o un precio que la fuente no da, produce sin-dato; los benchmarks y el alfa quedan NULL mientras no exista una fuente Total-Return. La honestidad es la feature.

### Fuentes verificadas

- `blueprint/gap-finder/decision-review.aurora.yaml` — el agregado: índice único `(decisionId, horizonMonths)`; `assetReturnPct`/`sectorReturnPct`/`marketReturnPct`/`alphaVs*Pct` decimal[8,4] nullable; `rangeReached` boolean nullable; `computedAt` NOT NULL (la review nace computada); serie append-only (D6: excluye `update`/`updateAndIncrement`/`upsert`). Sus notas confirman: `horizonMonths` int (no enum, D3), cron «fase posterior».
- `blueprint/gap-finder/decision.aurora.yaml` — `priceAtDecision` decimal[12,4] NOT NULL (base del sombra, BR-GAPFINDER-001), `createdAt` = «el instante desde el que corren los horizontes del seguimiento sombra», `benchmarkSector`/`benchmarkMarket` varchar (tickers fijados al decidir, ADR-012), `discardCategory` enum (6 valores), `decisionReviews` navegación inversa one-to-many.
- `blueprint/gap-finder/position.aurora.yaml` — `realizedPnl` decimal[18,2], `realizedPnlPct` decimal[8,4], `exitReason` enum (6), `openedAt`/`closedAt`, `benchmark*ReturnPct`/`alphaVs*Pct` decimal[8,4] **NULL** (sin fuente TR).
- `blueprint/gap-finder/investment-idea.aurora.yaml` — `discardCategory`/`discardComment`/`discardedAt` (triaje); `ticker` texto plano, **sin FK a company y sin precio al descartar** → coste de omisión de idea requiere precios históricos (fuera de alcance).
- `backend/src/@app/gap-finder/shared/services/gap-finder-surveillance.{scheduler,service}.ts` — **el calque exacto del cron**: `@Cron` fino + servicio testeable, gate `GAP_FINDER_SURVEILLANCE_ENABLED !== 'false'`, `pg_try_advisory_lock(553214789)` de sesión sobre cliente dedicado (`$client.connect()`), unlock fuera de `finally` (no-unsafe-finally), escritura vía handlers generados, un `getProfile` por ticker distinto, skip honesto por ticker (`SourceDownError`/`SourceRateLimitedError`/`SourceNotFoundError` → warn, sin escrituras, el resto continúa). Locks reservados existentes: 982374871 (token-retention), 674519283 (northwind-stock), 553214789 (surveillance).
- `backend/src/@app/gap-finder/judgment/domain/evaluators/` — `toFiniteNumber` (normaliza `numeric` de Drizzle string→number sin coaccionar `''`/`null` a 0) y `roundToScale` (redondeo a la escala del schema ANTES de persistir — el handler de decimales valida dígitos de `toString()` sin redondear; float nativo revienta con "exceeds precision"). Funciones puras, TDD directo.
- `backend/src/@api/gap-finder/judgment/graphql/gap-finder-judgment.graphql` + `resolvers/` — la superficie protocol-flow de V5: resolvers slim con `@Auth('gapFinder.judgment.access')` (query) / `@Auth('gapFinder.judgment.create')` (mutaciones), tipos consumidos de `@api/graphql`.
- `backend/src/@app/gap-finder/sources/infrastructure/ports/profile-provider.port.ts` — `getProfile(assetId): Promise<AssetProfile>` con `price?: number` y errores tipados; `buildAssetId({ticker})`.
- `frontend/.../workbench/features/{decisions,evolution,backtesting}/` — calques de composición: página con `listContainerClass('standalone')`, `WorkbenchPageHeader` (icono+título+subtítulo), `WorkbenchPageShell` (5 estados) para vistas de datos; `WorkbenchCard`; `formatEsNumber`/`NullableValue` (`— sin dato`); derivación presentacional pura.
- `frontend/.../workbench/ui/engine-version-table/` (V9) — el hit-rate está hoy **hardcodeado a `null`** con comentario DEFERRED que nombra `decision_review` como su fuente exacta; V6 lo enciende.
- `design_handoff_valuation_gap_finder/README.md` §V6 + `capturas/06-v6-post-mortem.png` — layout: fila 1 (`1.3fr 1fr 1fr`) OmissionCostCard / eficacia de esperas / P/L+AlphaBadge; fila 2 (`1fr 1.3fr`) retorno post-venta 90d / hit-rate por cubo (5 microbarras). Componentes de dominio V6 nuevos: `OmissionCostCard`, `AlphaBadge`.
- `gap-finder/PRD-valuation-gap-finder-v1.1.md` FR-24/FR-25/FR-38 (§2.3, §4.7, ADR-012), V6 en el catálogo de vistas.

## Decisions

### D1 — El precio al horizonte: ventana de tolerancia de maduración (la llamada de honestidad)

El sombra mide `assetReturnPct = (precioAlHorizonte / priceAtDecision − 1) × 100`. La ÚNICA fuente de precio disponible (decisión bloqueada 2) es `ProfileProvider.getProfile().price` — el precio de **HOY**, no de una fecha pasada arbitraria. De ahí la trampa: para una decisión cuyo horizonte de 6 meses venció hace 3 meses, el precio de hoy es el precio a 9 meses, no a 6. Usarlo sería fabricar.

**Decisión: solo se computa un horizonte que ACABA de madurar, dentro de una ventana de tolerancia.**

- `vencimiento(decision, h) = decision.createdAt + h meses` (h ∈ {6, 12, 24}). `createdAt` es el ancla del sombra según el schema.
- Se computa la review de `(decisionId, h)` **solo si** `hoy ≥ vencimiento` **y** `hoy ≤ vencimiento + SHADOW_REVIEW_TOLERANCE_DAYS` **y** aún no existe fila para ese par. En ese instante, el precio live ES —con un desfase acotado y registrado— el precio del horizonte.
- `SHADOW_REVIEW_TOLERANCE_DAYS = 14` (constante): con un cron semanal, garantiza que cada vencimiento cae en al menos una ventana (tolera un run perdido); el índice único hace la escritura once aunque dos runs caigan dentro. El desfase máximo (14 días sobre 6 meses ≈ 0,4 %) queda **registrado en `computedAt`** — la review nace con el instante exacto de medición, así el pequeño drift es transparente y auditable. No se necesita campo de schema nuevo.
- **Horizonte no alcanzado** (`hoy < vencimiento`) → no se computa (futuro). **Horizonte perdido** (`hoy > vencimiento + tolerancia`, p. ej. decisiones anteriores a que este cron existiese) → **sin-dato permanente**: NO se rellena con el precio de hoy, que sería el de otro horizonte. Esto implementa directamente la decisión bloqueada 4.

**Alternativa rechazada**: computar en cualquier momento con el precio de hoy y guardar la fecha de medición (Opción B del briefing). La rechazamos porque diluye el significado del horizonte: una fila «6m» medida a los 15 meses no es un retorno a 6 meses, y ningún consumidor (hit-rate, coste de omisión) puede distinguirla sin lógica extra. La ventana de tolerancia mantiene la semántica del horizonte limpia y el sin-dato honesto.

**Alternativa rechazada**: backfill con el agregado `historical-price`. Fuera de alcance (decisión bloqueada 1) y, además, `historical-price` es por company y muchas decisiones referencian tickers cuyo histórico no está garantizado. Cuando exista backfill fiable, un cambio posterior podrá rellenar los horizontes perdidos.

### D2 — Cobertura universal: TODAS las decisiones, todos los outcomes, incluidas posiciones cerradas

FR-24 es explícito: «para TODA decisión (incluidos descartes y posiciones ya cerradas)». El cron itera **todas las decisiones activas** (`deletedAt IS NULL`), sin filtrar por `outcome` ni por estado de posición:

- **DISCARD**: su `assetReturnPct` a 12m es el coste de omisión (¿cuánto costó descartarla?). Es la materia prima de la `OmissionCostCard`.
- **WAIT**: retorno del activo desde el precio al decidir (¿la espera fue sabia?).
- **ENTER** (posición abierta o cerrada): el sombra mide qué habría pasado **si se hubiera mantenido** hasta el horizonte, independientemente de que la posición se cerrara antes. Comparado con el `realizedPnl` del cierre, responde «¿vendiste pronto?» (retorno post-venta, FR-25).

El cron no distingue outcome al escribir la review: todas tienen `priceAtDecision` NOT NULL (BR-GAPFINDER-001), así que `assetReturnPct` es siempre computable. La segmentación por outcome/categoría/veredicto ocurre en la QUERY (D5), no en el cron.

### D3 — `rangeReached` y benchmarks: sin-dato honesto en v1

- **Benchmarks y alfa** (`sectorReturnPct`, `marketReturnPct`, `alphaVsSectorPct`, `alphaVsMarketPct`): siempre `null`. Decisión bloqueada: no hay fuente TR-index. El cron los deja NULL explícitamente; la query los expone como `null` → «— sin dato» con el nombre del benchmark y la divisa cuando el diseño lo pida. `decision.benchmarkSector`/`benchmarkMarket` (los tickers fijados al decidir) se conservan intactos para el día que exista la fuente.
- **`rangeReached`**: v1 **NO lo persiste** (queda `null`). Una sola muestra al horizonte no puede probar si el precio tocó el rango `[interestPriceLow, interestPriceHigh]` en algún momento intra-ventana; afirmar `false` desde una muestra sería tan deshonesto como fabricar. El observador continuo honesto del rango YA existe: la **vigilancia diaria de V5** (BR-GAPFINDER-023) transiciona el watchlist-item WAITING → ALERTED cuando el precio entra en rango. Por eso la **eficacia de esperas se deriva en la query (D5) del ciclo de vida del watchlist-item**, no de `rangeReached`. Cuando exista la serie de precios históricos, un cambio posterior podrá computar `rangeReached` con rigor.

### D4 — Cron sombra: scheduler fino + servicio testeable (calque V5)

Placement (`catalyst-project-structure`: infraestructura cron → `@app/<bc>/shared/services/`, provider-only en el module):

- `@app/gap-finder/shared/services/gap-finder-shadow-review.scheduler.ts` — FINO. `@Cron('0 7 * * 1', { name: 'gap-finder-shadow-review', timeZone: 'UTC' })` = **semanal**, lunes 07:00 UTC (PRD FR-38: «seguimiento sombra (semanal)»; hora distinta de la vigilancia diaria de las 06:00 para no golpear FMP a la vez). Gate `GAP_FINDER_SHADOW_REVIEW_ENABLED !== 'false'` (habilitado por defecto — feature core; apagado silencioso sería deshonesto; se desactiva en entornos sin FMP, igual que V5). Advisory lock de sesión `pg_try_advisory_lock(447829163)` sobre cliente dedicado (`$client.connect()`); **id NUEVO y distinto** de los reservados (982374871, 674519283, 553214789). Unlock fuera de `finally` con su propia captura (no-unsafe-finally). Delegación total al servicio.
- `@app/gap-finder/shared/services/gap-finder-shadow-review.service.ts` — la lógica: carga todas las decisiones activas con `decision` + `company` (para el ticker) + `decisionReviews` (para saber qué horizontes ya tienen fila). Agrupa por ticker; **un `getProfile` por ticker distinto** (presupuesto FMP explícito). Para cada decisión × horizonte {6,12,24}: aplica la ventana de tolerancia (D1), salta si ya existe fila (idempotencia), y si procede escribe la review vía `GapFinderCreateDecisionReviewHandler` (generado — conserva `@ApplySchema` + auditing) con `{ decisionId, horizonMonths, assetReturnPct: round4(...), sectorReturnPct: null, marketReturnPct: null, alphaVsSectorPct: null, alphaVsMarketPct: null, rangeReached: null, computedAt: now }`. Skip honesto por ticker ante error de fuente (warn, sin escrituras; el resto continúa). Devuelve `{ computed, skippedTickers, skippedNotMatured, skippedAlreadyPresent }` para el log.

**Sin transacción**: cada fila `decision-review` es una única escritura independiente e idempotente por la clave natural; una fila fallida no debe revertir las demás (calque del skip-por-ítem de V5). No hay atomicidad multi-agregado que preservar. El handler generado se llama con `handlerMeta` por defecto (`undefined`), como los updates del servicio de vigilancia de V5.

Wiring: `ScheduleModule` ya está importado en `gap-finder.module.ts` desde V5 (sin `forRoot`, regla del precedente SAP); solo se añaden el scheduler y el servicio a `providers` (no exportados).

### D5 — Query `gapFinderPostMortem`: agregación server-side honesta (calque `surveillance-snapshot`)

Igual que V5 puso la evaluación en backend para que vista y cron no discrepen (D3 de V5), la **matemática del post-mortem vive en backend** y el frontend solo deriva presentación. Anatomía protocol-flow (HR-FLOWS-001): handler de lectura `PostMortemHandler` en `@app/gap-finder/judgment/application/post-mortem.handler.ts`, resolver slim `@Auth('gapFinder.judgment.access')` en `@api/gap-finder/judgment/resolvers/gap-finder-post-mortem.resolver.ts`, SDL en `gap-finder-judgment.graphql`, spread en `gap-finder.module.ts`.

`gapFinderPostMortem` agrega (funciones puras compartidas, TDD directo):

- **Coste de omisión** (`omissionCostByCategory`): decisiones `DISCARD` con review a 12m, agrupadas por `discardCategory`; por grupo, retorno medio (`assetReturnPct` medio) y `n`. Signo positivo = te costó descartarla; negativo = el descarte fue correcto. Categorías sin review a 12m → `n: 0`, media `null` (sin-dato).
- **Eficacia de esperas** (`waitEfficacy`): derivada del ciclo de vida del watchlist-item de las decisiones `WAIT` (D3): `reachedExecuted` (item CONVERTED), `reachedNotExecuted` (ALERTED→ARCHIVED, «llegó tu precio y no entraste»), `notReached` (WAITING/ARCHIVED sin haber pasado por ALERTED). Sin fabricación: si no hay señal, cuenta como no-alcanzado honesto.
- **P/L y alfa** (`positionsPnl`): posiciones CLOSED, `realizedPnl`/`realizedPnlPct` medios/agregados por `exitReason`; `alphaVsSector`/`alphaVsMarket` **siempre `null`** (sin-dato) con caveat de muestra pequeña.
- **Retorno post-venta** (`postSaleReturn`): para posiciones CLOSED cuya decisión tiene review posterior al cierre, compara `realizedPnlPct` (lo que capturaste) vs `assetReturnPct` al horizonte (lo que habría hecho si mantenías). Sin-dato si no hay review madura.
- **Hit-rate por cubo del baremo** (`hitRateByVerdict`): decisiones `ENTER` unidas a su `study.verdict` (el cubo del baremo, 5 niveles) con review a 12m; por cubo, fracción con `assetReturnPct > 0` y `n`. Es exactamente la métrica que el dashboard V9 declara DEFERRED. Cubos sin datos → `rate: null` (sin-dato).

Todos los porcentajes se **redondean a la escala del schema (`round4`) antes de exponerse**; `null` nunca se coacciona a 0. Un ticker sin precio no tumba la query (el post-mortem lee filas ya computadas por el cron, no llama a la fuente live salvo para el precio «actual» opcional de contexto, que degrada a sin-dato por fila).

**Alternativa rechazada**: agregar en el frontend leyendo los CRUD generados de `decision-review` + `decision` + `position`. Repartiría la matemática del hit-rate y el redondeo entre cliente y servidor, multiplicaría lecturas (N+1) y arriesgaría discrepancias con futuras vistas. La agregación server-side es la única verdad, calcada de la filosofía de V5.

### D6 — El agregado `decision-review` no cambia; escritura solo por el cron

La query LEE `decision-review` (vía el handler compuesto que hace los joins) y el cron ESCRIBE filas nuevas vía el create generado. Nadie actualiza ni borra reviews en el flujo normal (serie append-only, D6 del schema; `update`/`upsert` ya excluidos). El recompute administrativo (borrar + recrear con datos corregidos) queda fuera de alcance. No se toca el YAML del agregado — **si en review se detectara necesidad de un campo nuevo (p. ej. `measuredAt` separado de `computedAt`), se ESCALA como bloqueo**; el análisis actual confirma que `computedAt` cubre la fecha de medición y no hace falta.

### D7 — Vista V6 «Post-mortem» (calque de composición V4/V5)

`frontend/.../workbench/features/postmortem/`:

- `postmortem.page.ts` — default export, calque de `evolution.page.ts`/`decisions.page.ts`: `listContainerClass('standalone')`, `provideTranslocoScope('gap-finder')` + `provideIcons` (icono `lucideTelescope`), `WorkbenchPageHeader` (título «Post-mortem», subtítulo del handoff «espejo del analista — honesto, no complaciente»), `WorkbenchPageShell` con los estados obligatorios (normal/cargando/vacío/error). **La página posee strings y derives; los hijos son renderers dumb.** Datos: `gapFinderPostMortem` vía composable de data-access (`fetchPolicy: 'network-only'` — un post-mortem cacheado mentiría). Es una vista de datos (dashboard-style), por eso usa `WorkbenchPageShell`, NO el patrón de lista `au-data-table`.
- Fila 1 (`grid 1.3fr 1fr 1fr`): `omission-cost-card.component.ts` (barras horizontales por categoría, rojo = te costó / verde = descarte correcto, labels mono con signo), `wait-efficacy-card.component.ts` (stat p. ej. 5/9 + desglose alcanzada-ejecutada / alcanzada-no-ejecutada (ámbar) / no-alcanzada + nota franca), `pnl-alpha-card.component.ts` (stat P/L + `alpha-badge.component.ts` «— sin dato» hasta que existan benchmarks, siempre nombrando benchmark + divisa + caveat de muestra pequeña).
- Fila 2 (`grid 1fr 1.3fr`): retorno post-venta 90d (stat + lectura honesta), `hit-rate-summary.component.ts` (5 microbarras con % y n; umbrales de color ≥60 verde, ≥50 chart-2, <50 ámbar; sin-dato cuando `rate` es null).
- `AlphaBadge` y `OmissionCostCard` son los dos componentes de dominio nuevos del handoff. Numérica en mono/tabular-nums, es-ES (`formatEsNumber`), sin-dato como chip de primera clase, nunca 0 ni celda vacía.
- Navegación: item «Post-mortem» en `workbench.navigation.ts` (tras «Backtesting» o junto a las vistas de análisis, orden del mockup), icono `lucideTelescope`, permiso `gapFinder.judgment.access`. Ruta `postmortem` en `workbench.routes.ts` (sin `:id` — es una vista agregada, sin selector). i18n: claves nuevas en scope `gap-finder` es/en (incluye empties `NoPostMortemData`-style).
- **Dashboard V9**: el `engine-version-table` deja de hardcodear `null` en el hit-rate; su derive consume el `hitRateByVerdict` de `gapFinderPostMortem` (o la fuente `decision-review` que este cambio enciende). Cambio mínimo y aditivo — no altera el contrato del dashboard.

### D8 — Permiso: se reutiliza `gapFinder.judgment.access` (no se crea permiso nuevo)

La query `gapFinderPostMortem` expone datos DERIVADOS de los mismos agregados que V5 ya protege con `gapFinder.judgment.access` (decisiones, sus reviews, posiciones). Es la misma superficie de datos y el mismo rol (el analista que decide es el que revisa su propio juicio). Crear `gapFinder.postmortem.access` fragmentaría el acceso sin beneficio de seguridad: quien ve sus decisiones debe ver su post-mortem. Por eso **se reutiliza** el permiso existente; no hay seed nuevo. El cron es interno (sin permiso). La query es de solo lectura y no expone dato sensible adicional. Justificación registrada aquí para el security-review.

## Test strategy

TDD activo (red → green → refactor) para todo lo hand-written; los ficheros `@aurora-catalyst-generated` quedan excluidos.

- **Backend unit** — `pnpm --filter aurora-back test -- <fichero>`:
  - Funciones puras: `computeHorizonMaturity(createdAt, h)` y la ventana de tolerancia (no-alcanzado / dentro / perdido), `computeAssetReturnPct(priceAtDecision, priceAtHorizon)` con `round4` y normalización `toFiniteNumber` (numeric-string de Drizzle, sin coaccionar `''`/`null` a 0), agregadores del post-mortem (omisión por categoría, hit-rate por cubo, eficacia de esperas desde ciclo de vida, retorno post-venta) — cada uno con caso sin-dato (`null` propagado, nunca 0 fabricado).
  - Servicio del cron: escribe review para un horizonte recién madurado; NO escribe uno no alcanzado ni uno perdido (fuera de ventana); idempotente (no re-escribe una fila existente); cobertura universal (DISCARD/WAIT/ENTER, posición cerrada incluida); un `getProfile` por ticker distinto; skip honesto por ticker ante error de fuente sin tocar los demás; benchmarks/alfa/rangeReached siempre `null`.
  - El resolver se cubre por code-review + e2e (limitación Jest+`@Auth` ESM); el handler de la query se testea DIRECTO.
- **Backend e2e** — `backend/test/acceptance/gap-finder/`: `gapFinderPostMortem` devuelve las agregaciones esperadas sobre un seed de decisiones+reviews, con benchmarks/alfa en `null`; 401/403 sin `gapFinder.judgment.access`. Test citando **`@rule BR-GAPFINDER-025`** (honestidad: sin-dato donde no hay fuente; nunca retorno fabricado) y **`@rule BR-GAPFINDER-026`** (cobertura: un DISCARD aparece en el coste de omisión).
- **Frontend unit** — `pnpm --filter aurora-front test -- <fichero>`: derives presentacionales (colores de hit-rate por umbral, signo/color de coste de omisión, mapeo de estados del shell), `AlphaBadge` renderiza «— sin dato» cuando el alfa es `null`, `OmissionCostCard` no pinta barra para categorías con `n: 0`.
- Cada test debe FALLAR si se rompe la lógica que cubre (sin tests tautológicos sobre mocks).

## Risks

- **Horizontes perdidos = sin-dato permanente** (D1): las decisiones anteriores a este cron (o fuera de ventana) nunca tendrán review. Es honesto y deliberado, pero el post-mortem se verá «vacío» al principio; la vista debe comunicar «aún no hay horizontes madurados» sin parecer un error. Mitigado con el estado vacío explícito.
- **Presupuesto FMP**: cron semanal, un `getProfile` por ticker distinto con decisión cuyo horizonte madura esa semana. Volumen bajo. La query de post-mortem NO llama a la fuente (lee reviews ya computadas), salvo un precio «actual» opcional de contexto que degrada a sin-dato.
- **Desfase de la ventana de tolerancia** (D1): hasta 14 días de drift entre el horizonte exacto y la medición. Acotado (~0,4 % sobre 6m), registrado en `computedAt`, aceptado. Si en el futuro importa la precisión al día, se recorta la ventana con cron diario (a cambio de más llamadas FMP) o se usa historical-price.
- **Carrera cron↔recompute manual**: inexistente en v1 (no hay recompute automático); el advisory lock ya excluye crons concurrentes.
- **Doble registro de `ScheduleModule.forRoot()`**: evitado — `ScheduleModule` ya está importado sin `forRoot` desde V5; solo se añaden providers. Vigilar en review que nadie añada `forRoot`.
- **Deriva benchmark/alfa**: el diseño mantiene los campos NULL de forma consistente en `decision-review` y `position`; vigilar que ninguna capa (query, frontend) fabrique un 0 o un placeholder numérico en lugar del sin-dato.
