## Why

El producto **Valuation Gap Finder** (herramienta de análisis de valoración para un único analista) tiene ya construida su espina dorsal de dominio en backend: ingesta FMP → motor puro de valoración (baremo / fair-value / DCF) → FX point-in-time → precio histórico → runner de backtesting walk-forward (`ENGINE_VERSION 1.1.0`). Sobre ese backend existe un diseño visual de **9 vistas de analista** (V1–V9) en `design_handoff_valuation_gap_finder/`.

Hoy el frontend solo tiene los **23 módulos CRUD generados** por `catalyst generate` (bajo `frontend/src/app/domains/admin/bounded-contexts/gap-finder/`) y **cero UI de analista**. Los CRUD son útiles como back-office pero NO son el producto: el analista necesita las páginas de flujo del PRD, no formularios de tabla.

De las 9 vistas, **solo V9 (Backtesting) está respaldada por datos reales al 100%** hoy: `computeBacktestMetrics` produce `bucketMeans / isMonotonic / topBottomSpread / quintileMeans / subperiodStability` y lo persiste en `backtest-run.params.report`. Las otras 8 vistas dependen de lógica aún no construida (informe narrativo, sentimiento, decisión/post-mortem, costes IA, salud). Por eso V9 es el **vertical slice pattern-setter**: la primera vista real, la que fija el patrón que heredarán las 8 restantes.

Esta es la **change 1 de un programa multi-change** (tier Complex). Su alcance son las **FUNDACIONES** del área de analista (workbench) + la vista V9 como demostración del patrón.

## What Changes

- **Nuevo subárbol hand-authored `workbench/`** dentro del BC gap-finder del frontend: `frontend/src/app/domains/admin/bounded-contexts/gap-finder/workbench/`, con su PROPIO `workbench.routes.ts` y `workbench.navigation.ts`, SIN cabecera `@aurora-catalyst-generated` (sobrevive a `catalyst generate`). Es hermano de los 23 módulos CRUD generados y de su `gap-finder.routes.ts` / `gap-finder.navigation.ts` generados, que **no se tocan**.

- **Page-shell reutilizable de 5 estados** (`workbench/ui/workbench-page-shell`): normal / cargando (`hlm-skeleton`) / vacío (patrón empty con acción) / error (`hlm-alert` destructive + «Reintentar» + «Ver salud del sistema») / degradado (banner ámbar + chips «sin dato»). Es el andamio que heredará cada vista futura — el núcleo de "fundaciones".

- **Vista V9 Backtesting** (`workbench/features/backtesting`), compuesta por:
  - **MonotonicityChart**: barras por cubo de veredicto (ECharts theme-aware, rampa `destructive → muted → success`, valores mono encima, badge «Monotónica»/«No monotónica», línea de metadatos `engine vX.X · n · años`).
  - **Spread Q5−Q1 por subperíodo**: microbarras + valor pp mono + lectura honesta.
  - **Tabla comparativa de engine_versions**: lista de backtest-runs por `engineVersion` (monotonía, spread, hit-rate, n).

- **Swap de composición del sidebar**: en `frontend/src/app/domains/admin/navigation-data.ts`, el grupo del array `projects` deja de renderizar la navegación CRUD plana generada (`...gapFinderNavigation`) y pasa a renderizar la navegación hand-authored del workbench (`...gapFinderWorkbenchNavigation`, label de grupo «Valuation Gap Finder»). Así NO hay dos grupos gap-finder en el sidebar. Las rutas CRUD siguen alcanzables por URL (`/gap-finder/<módulo>`), solo salen del menú.

- **Componentes de dominio LOCALES** a `workbench/ui/` (Solution mode): NO se promueven a `@aurora/components` (sin stories ni overhead de Framework mode en esta fase).

- **Datos V9 sin cambio de backend**: `backtest-run.params` ya se expone como escalar `JSON` sobre GraphQL (mismo patrón que `study.fullReport`). El frontend consume `gapFinderPaginateBacktestRuns` / `gapFinderFindBacktestRunById` y parsea `params.report` con un **tipo TS espejo** (`BacktestReport`). No hace falta ningún campo/consulta GraphQL nuevo. (Verdict del technical check — ver design.md §Data access.)

- **i18n**: nuevo scope `gap-finder` (lazy) para las etiquetas de la vista + claves de grupo/ítem en el scope `navigation` (eager) para el sidebar.

## In scope

- El subárbol `workbench/` (routing + navegación + page-shell) como fundación reutilizable.
- La vista V9 Backtesting completa (página + MonotonicityChart + spread microbars + tabla engine-versions) con datos reales.
- El swap de navegación del sidebar (workbench en vez de CRUD plano).
- El tipo TS espejo de `BacktestReport` y el mapper `params.report` → opciones de ECharts.
- i18n de la vista y del grupo de navegación.

## Out of scope (diferido a changes posteriores del programa)

- **Lanzador global ⌘K (`hlm-command`)**: prematuro con una sola vista; se difiere hasta que haya varias vistas navegables.
- **TraceableNumber con drill-down completo**: V9 usa números mono planos. Las métricas de backtest son valores computados agregados, SIN fuente/timestamp por-número, así que no hay nada que "trazar"; introducir TraceableNumber aquí sería andamio sin caso de uso (YAGNI, HR-MODES-001).
- **Subgrupo de navegación "Maestros" + limpieza de CRUDs**: es el **paso 4** del programa (limpieza), no esta change. Los 23 CRUD siguen existiendo y alcanzables por URL.
- **Vistas V1–V8**: cada una es su propia change futura, apoyada en el page-shell y el patrón de dominio que fija esta change (V3 informe, V4 evolución, V1/V2 triaje/lanzar, V5 decisiones, V6 post-mortem, V7 costes IA, V8 salud).
- **Promoción de componentes a `@aurora/components`**: se evaluará en Framework mode cuando un componente se demuestre reutilizable entre vistas; ahora viven locales al workbench.

## Program context (multi-change)

| Paso | Alcance | Change |
| --- | --- | --- |
| **1 (ESTA)** | Fundaciones del workbench + V9 Backtesting (pattern-setter) | `add-gap-finder-analyst-workbench-backtesting` |
| 2..N | Vistas V1–V8, cada una completando su lógica de dominio si falta | changes futuras |
| Final | Limpieza: subgrupo "Maestros", retirar CRUDs que no son producto | change de limpieza (paso 4) |

## Business rules affected

None. La vista V9 es **read-only** sobre datos ya persistidos por el runner de backtesting; no crea ni modifica ninguna invariante de dominio. Las reglas `BR-GAPFINDER-*` que gobiernan el motor/backtest siguen intactas y no se citan desde código de UI. (Consultado `cliter/gap-finder/business-rules/` vía el índice: ninguna regla gobierna la capa de presentación.)

## Harness rules applicable

- **HR-CODEGEN-001 — COMPLY (blocking, `frontend/src/app/**`)**: el workbench es un subárbol NET-NEW de UI de analista, NO un shadow module ni una copia paralela de un módulo generado para "no tocarlo". Los 23 CRUD generados quedan intactos y alcanzables por URL. El único fichero generado-adyacente editado es `navigation-data.ts` (composition root SIN cabecera `@aurora-catalyst-generated`, hand-maintained), donde se cambia qué navegación se compone. No se crea ningún barrel/módulo paralelo para evitar editar un generado.
- **HR-MODES-001 — COMPLY (informational, `frontend/src/app/**`)**: Solution mode. Los componentes de dominio viven locales a `workbench/ui/` (no se generaliza a `@aurora/components` sin caso de reutilización demostrado); V9 usa números mono planos (no TraceableNumber especulativo). El page-shell reutilizable NO es generalización prematura: su caso de uso —las 8 vistas restantes del programa— es visible e inminente (paso 1 de un programa multi-change), no hipotético.
- **HR-BARRELS-001 — COMPLY (informational, `frontend/.../bounded-contexts/**`)**: los imports del workbench van por barrel — `from '@aurora'` (barrel único frontend) para chart/graphql/servicios, `@spartan-ng/helm/*` por sus barrels, y si se reutiliza el config generado de backtest-run se importa por el barrel del módulo (`.../gap-finder/backtest-run`), nunca por deep-path a `data-access/*`. Los imports internos del propio workbench usan rutas relativas `./` (caso 6, permitido).
- **HR-BARRELS-002 — COMPLY (blocking, no aplica en sustancia)**: regla de contenido de barrels de `@bridges` (backend). Esta change no toca `@bridges` ni ninguna superficie backend.

Ninguna otra HR gobierna los paths tocados (sin `@bridges`, sin `@api/**/*.module.ts`, sin `@aurora/**` de backend, sin `@app/**`).

## Security gate

**NO fires.** La change es frontend-only y read-only, y **reutiliza permisos existentes**: la vista V9 se gatea con `gapFinder.backtestRun.get` (el gate real de lectura del resolver) y el grupo con `gapFinder.access`, ambos ya sembrados. NO añade endpoint nuevo, NO añade permiso nuevo, NO añade secreto (SOPS/env), NO toca autenticación/autorización (`o-auth/`, `iam/`, guards, `@Auth`), NO hay uploads, NO hay queries raw, NO hay cripto/token/sesión. Superficie de seguridad intacta → `/security-review` no se ejecuta.

## Impact

- **Código (frontend, aditivo)**:
  - `frontend/src/app/domains/admin/bounded-contexts/gap-finder/workbench/` — subárbol nuevo completo (routes, navigation, ui/, features/, data-access/, types).
  - `frontend/src/app/domains/admin/navigation-data.ts` — swap `...gapFinderNavigation` → `...gapFinderWorkbenchNavigation` en el array `projects` (hand-maintained; ver caveat de regen en design.md).
  - `frontend/src/app/domains/admin/routes.ts` — ruta hacia `workbench.routes.ts` (o punto de montaje del workbench dentro de la ruta gap-finder existente; ver design.md §Routing).
  - `frontend/src/app/domains/admin/layout/sidebar/nav-main.ts` — registrar los iconos del workbench (spread hand-maintained, mismo patrón que los iconos por-BC).
  - `frontend/public/i18n/gap-finder/{es,en}.json` — nuevo scope de la vista; `frontend/public/i18n/navigation/{es,en}.json` — claves de grupo/ítem del workbench.
- **Backend**: **ninguno**. `backtest-run.params` ya se expone como `JSON` (verificado).
- **Sin nuevas dependencias**: ECharts 6.1.0 ya instalado (`@aurora/components/chart`); todos los `hlm-*` necesarios presentes.
- **Sin migración de datos**.
- **Tier**: Complex. Gates: TDD activo, `judgment-day` (doble review, fresh context) antes de commit/PR. `/security-review` NO aplica (superficie intacta, ver arriba).
