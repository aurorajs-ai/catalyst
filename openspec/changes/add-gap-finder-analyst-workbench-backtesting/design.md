# Design — Gap Finder Analyst Workbench + V9 Backtesting

## Context and goal

Construir la **fundación del área de analista** ("workbench") del Valuation Gap Finder y, sobre ella, la primera vista real (V9 Backtesting) como pattern-setter. La fundación debe: (a) convivir con los 23 módulos CRUD generados sin que `catalyst generate` la pise, (b) ofrecer un page-shell de 5 estados que hereden las 8 vistas futuras, y (c) fijar el patrón de "componente de dominio local + página que compone + data-access por fetcher".

No hay decisión de diseño abierta que resolver con el usuario: la ubicación (subárbol hand-authored), el swap de navegación, la localidad de los componentes y la fuente de datos (V9 sobre `backtest-run.params.report`) están cerradas. Este documento las materializa.

## Decision 1 — Workbench como subárbol hand-authored dentro del BC

El workbench vive DENTRO del BC gap-finder del frontend, como hermano de los módulos CRUD, pero es hand-authored (sin cabecera `@aurora-catalyst-generated`).

```
frontend/src/app/domains/admin/bounded-contexts/gap-finder/
├── gap-finder.routes.ts              # GENERADO — no se toca (rutas CRUD)
├── gap-finder.navigation.ts          # GENERADO — no se toca (nav CRUD plana)
├── gap-finder-icons.providers.ts     # GENERADO — no se toca
├── index.ts                          # GENERADO — barrel del BC
├── backtest-run/                     # GENERADO — módulo CRUD (fuente de datos de V9)
│   └── data-access/backtest-run.graphql.ts   # BACKTEST_RUN_*_CONFIG (query/key/fields)
├── ... (22 CRUD más) ...
└── workbench/                        # NUEVO — hand-authored, sin cabecera generated
    ├── workbench.routes.ts           # rutas del área de analista (lazy)
    ├── workbench.navigation.ts       # export gapFinderWorkbenchNavigation: NavItem[]
    ├── workbench-icons.providers.ts  # iconos lucide del workbench (flask-conical, …)
    ├── index.ts                      # barrel: re-exporta navigation + icons
    ├── ui/                           # componentes de dominio LOCALES (Solution mode)
    │   ├── workbench-page-shell/     # andamio de 5 estados (reutilizable)
    │   │   └── workbench-page-shell.component.ts
    │   ├── monotonicity-chart/       # barras por cubo de veredicto (ECharts)
    │   │   ├── monotonicity-chart.component.ts
    │   │   └── monotonicity-chart.options.ts   # builder puro de EChartsCoreOption (testeable)
    │   ├── spread-microbars/         # Spread Q5−Q1 por subperíodo
    │   │   └── spread-microbars.component.ts
    │   └── engine-version-table/     # comparativa de engine_versions
    │       └── engine-version-table.component.ts
    ├── features/
    │   └── backtesting/
    │       └── backtesting.page.ts   # página V9: compone shell + ui/* (default export)
    └── data-access/
        ├── backtesting.types.ts      # tipo TS espejo de BacktestReport (+ mapper)
        └── backtesting.resolver.ts   # ResolveFn: pre-carga los backtest-runs (fetcher)
```

**Por qué dentro del BC y no en un dominio aparte**: cohesión — la UI de analista pertenece conceptualmente a gap-finder; el swap de navegación es un cambio de una línea; y reutiliza el config GraphQL generado del módulo `backtest-run` por su barrel. **Por qué hand-authored**: el motor de origin de catalyst nunca pisa un fichero sin cabecera generada; el subárbol es invisible para el aggregator del CLI (que solo toca `gap-finder.routes.ts`/`gap-finder.navigation.ts` y hace spreads en los composition roots).

## Decision 2 — Routing y swap de navegación

### Routing

La ruta gap-finder ya existe en `frontend/src/app/domains/admin/routes.ts`:

```ts
{ path: 'gap-finder',
  loadChildren: () => import('./bounded-contexts/gap-finder/gap-finder.routes').then((m) => m.gapFinderRoutes) }
```

El workbench se monta como un lazy-child adicional. Opción elegida: **una ruta hermana `gap-finder/workbench`** en `admin/routes.ts` que carga `workbench.routes.ts`. Deja las rutas CRUD (`gap-finder/...`) intactas y alcanzables, y aísla el workbench del fichero generado.

```ts
// admin/routes.ts (hand-maintained; añadir junto a la ruta gap-finder existente)
{ path: 'gap-finder/workbench',
  loadChildren: () => import('./bounded-contexts/gap-finder/workbench/workbench.routes').then((m) => m.gapFinderWorkbenchRoutes) }
```

`workbench.routes.ts` define la vista V9 como default child y aplica el guard/permiso de lectura:

```ts
export const gapFinderWorkbenchRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'backtesting' },
  { path: 'backtesting',
    loadComponent: () => import('./features/backtesting/backtesting.page'),
    resolve: { backtestRuns: backtestingResolver } },
];
```

> Nota: el permiso se materializa en el `permission` del `NavItem` (filtrado del sidebar) y en el `@Auth` del backend (ya existente). La ruta no necesita un guard de permiso propio más allá del `authenticationGuard` que ya envuelve el layout admin; el filtro de menú + el gate del resolver GraphQL cubren el acceso.

### Nav composition swap (punto exacto)

La composición del sidebar ocurre en `frontend/src/app/domains/admin/navigation-data.ts`. Hoy el grupo `projects` incluye:

```ts
projects: [
  { title: 'Dashboard', translation: 'navigation.Dashboard', url: '/dashboard', icon: 'lucideLayoutDashboard' },
  ...northwindNavigation,
  ...gapFinderNavigation,   // ← navegación CRUD plana GENERADA (23 ítems)
] satisfies NavItem[],
```

El swap: **sustituir `...gapFinderNavigation` por `...gapFinderWorkbenchNavigation`** (importado desde `./bounded-contexts/gap-finder/workbench`). Se retira también el import de `gapFinderNavigation` de este fichero (el fichero generado `gap-finder.navigation.ts` NO se borra — solo deja de importarse aquí).

```ts
import { gapFinderWorkbenchNavigation } from './bounded-contexts/gap-finder/workbench';
// ...
projects: [
  { title: 'Dashboard', ... },
  ...northwindNavigation,
  ...gapFinderWorkbenchNavigation,   // grupo "Valuation Gap Finder" con la vista Backtesting
] satisfies NavItem[],
```

`gapFinderWorkbenchNavigation` declara un grupo colapsable:

```ts
export const gapFinderWorkbenchNavigation: NavItem[] = [
  { title: 'Valuation Gap Finder', translation: 'navigation.ValuationGapFinder',
    url: '/gap-finder/workbench', icon: 'lucideFlaskConical', permission: 'gapFinder.access',
    items: [
      { title: 'Backtesting', translation: 'navigation.Backtesting',
        url: '/gap-finder/workbench/backtesting', icon: 'lucideFlaskConical',
        permission: 'gapFinder.backtestRun.get' },
    ] },
];
```

### Caveat de regeneración (documentado, con tarea de verificación)

`navigation-data.ts` es un composition root hand-maintained (sin cabecera generada). El aggregator del CLI (`registerBcAggregatorInNavMain` y equivalente para nav) inserta el import+spread de la navegación de un BC cuando ese BC se (re)genera. Riesgo: un futuro `catalyst generate` de gap-finder podría **reinyectar** `...gapFinderNavigation`, reapareciendo el grupo CRUD plano. Mitigación:

- Por el modelo de origin (hash de fichero completo; el motor no pisa un fichero editado sin cabecera generada), la edición manual **sobrevive**; en el peor caso deja un `.origin` a reconciliar.
- Tarea de verificación en `tasks.md`: tras cualquier `catalyst generate` de gap-finder, confirmar que `navigation-data.ts` sigue apuntando al workbench; si el aggregator reinyectó `gapFinderNavigation`, retirarlo de nuevo.

### Iconos

`nav-main.ts` reúne los iconos por-BC con spreads hand-maintained (`...gapFinderIcons`, etc.). El workbench aporta `workbench-icons.providers.ts` (p.ej. `lucideFlaskConical` para backtesting) y `nav-main.ts` añade `...gapFinderWorkbenchIcons` al `provideIcons`. Si un icono ya existe en `gapFinderIcons`, no se duplica (evita TS2783, como documenta el comentario existente en `nav-main.ts`).

## Decision 3 — Page-shell reutilizable de 5 estados

`WorkbenchPageShell` es el andamio que TODA vista futura hereda. Contrato de entrada: un estado discriminado + slots de contenido.

```ts
type WorkbenchState = 'normal' | 'loading' | 'empty' | 'error' | 'degraded';
```

| Estado | Render | Componentes |
| --- | --- | --- |
| `normal` | Proyecta el contenido real (`<ng-content>`) | — |
| `loading` | Silueta del contenido real | `hlm-skeleton` |
| `empty` | Título + descripción + una acción | patrón empty + `hlm-button` outline |
| `error` | Alerta + «Reintentar» (output) + «Ver salud del sistema» (link V8, futuro) | `hlm-alert` variant destructive |
| `degraded` | Banner ámbar (fuente caída + timestamp) sobre el contenido; campos afectados como chip «— sin dato» | banner `--warning` + chips `--muted` |

Inputs/outputs (signals):

- `input<WorkbenchState>()` — estado (en producción derivado de las queries: `loading` de la composable, `error` del catch, `empty` de resultado vacío, `degraded` de un flag de cobertura/fuente; NO un switch manual como el conmutador solo-prototipo del design).
- `input()` para título/descripción del empty y mensaje de error.
- `output()` `retry` — lo emite el botón «Reintentar»; la página lo re-dispara al resolver/composable.

**«Sin dato» es estado de primera clase**: un chip `— sin dato` (fondo `--muted`, píldora), nunca un cero ni celda vacía. Se expone como un pequeño componente/dirección de presentación reutilizable dentro de `ui/` para que las vistas futuras lo compartan.

Regla transversal de theming de ECharts (del design y ya implementada en `@aurora/components/chart`): los tokens se resuelven a valores computados en runtime (canvas no lee `var()`); el chart re-renderiza al cambiar tema vía MutationObserver. Las vistas NO reimplementan esto: consumen `<aurora-chart [options]="...">` de `@aurora`.

## Decision 4 — Data access (JSONB technical-check VERDICT)

**Verificado en backend (read-only):**

- `backtest-run.params` se expone sobre GraphQL como escalar **`JSON`** (`params: JSON`, nullable) en `backend/src/@api/gap-finder/backtest-run/graphql/gap-finder-backtest-run.graphql`. El escalar `JSON` está registrado globalmente (`graphql-type-json` en `graphql-config.module.ts`; `scalar JSON` en `core.graphql`).
- Es el **patrón establecido** del proyecto para columnas JSONB: `study.fullReport: JSON` usa exactamente la misma convención.
- **Verdict: NO hace falta ajuste de backend.** El frontend consulta `params` y lee `params.report` tal cual. El escalar es opaco (sin subselección de campos), así que el `.report` llega como objeto sin tipar → el ÚNICO trabajo frontend es un **tipo TS espejo**.

**Permiso de lectura (verificado):** los cuatro resolvers de lectura de backtest-run llevan `@Auth('gapFinder.backtestRun.get')` (NO `.access`). `gapFinder.backtestRun.access` existe pero es el permiso de acceso a nivel de BC. La vista V9 se gatea con `gapFinder.backtestRun.get` (ítem de nav + gate real del resolver GraphQL); el grupo con `gapFinder.access`.

**Tipo TS espejo** (en `workbench/data-access/backtesting.types.ts`), reflejando `backend/.../backtest/application/backtest-runner.types.ts` y `engine/domain/calculators/backtest-metrics.ts`:

```ts
export type Verdict =
  | 'HIGHLY_OVERVALUED' | 'OVERVALUED' | 'FAIRLY_VALUED' | 'UNDERVALUED' | 'HIGHLY_UNDERVALUED';

export interface VerdictBucketMean { verdict: Verdict; mean: number | null; n: number; }
export interface CompositeScoreQuintileMean { quintile: number; mean: number | null; n: number; }
export interface SubperiodBucketMeans {
  subperiod: 'first' | 'second';
  bucketMeans: VerdictBucketMean[];
  isMonotonic: boolean;
}
export interface BacktestMetricsReport {
  coverage: number;
  bucketMeans: VerdictBucketMean[];
  isMonotonic: boolean;
  quintileMeans: CompositeScoreQuintileMean[];
  topBottomSpread: number | null;
  subperiodStability: SubperiodBucketMeans[];
}
export interface BacktestReport {
  engineVersion: string;
  coverage: { total: number; computed: number; skipped: number };
  horizons: {
    fwdReturn6M: BacktestMetricsReport;
    fwdReturn12M: BacktestMetricsReport;
    fwdReturn24M: BacktestMetricsReport;
  };
}
```

> **Ojo con la forma real del report**: es `report.horizons.{fwdReturn6M|fwdReturn12M|fwdReturn24M}`, cada horizonte un `BacktestMetricsReport`. V9 elige un horizonte por defecto (12M) para la diana de monotonía. El "Spread Q5−Q1 por subperíodo" del design se **deriva** de `subperiodStability[].bucketMeans` (media del cubo top menos la del bottom por subperíodo); `topBottomSpread` es el spread global del horizonte. El mapper debe documentar esta derivación (lectura honesta, no inventar números).

**Acceso, por capa (skill catalyst-data-layer):**

- El **resolver** (`backtesting.resolver.ts`, `ResolveFn`) usa un **fetcher** (`queryPaginate`/`queryGet` de `@aurora`) con el `BACKTEST_RUN_LIST_CONFIG` generado (importado por el barrel del módulo `.../gap-finder/backtest-run`, HR-BARRELS-001), pidiendo `params` en `fields`. Pre-carga los runs.
- La **página** consume el dato pre-cargado desde `route.snapshot.data['backtestRuns']` y, si necesita refetch reactivo, una composable `useGraphql*` de `@aurora`. El parseo `params.report` → `BacktestReport` es un mapper puro y testeable.

## Decision 5 — Component placement y patrón de dominio (para las 8 vistas restantes)

- **Regla de ubicación**: los componentes de dominio de una vista viven LOCALES a `workbench/ui/` (Solution mode, HR-MODES-001). NO se promueven a `@aurora/components` (que exigiría stories y Framework mode) hasta que se demuestre reutilización entre vistas. Cuando eso ocurra, la promoción es una decisión de Framework mode aparte.
- **Patrón de dominio (pattern-setter para V1–V8)**: cada vista = una `*.page.ts` (routed, default export) que compone `WorkbenchPageShell` + N componentes de dominio "tontos" de `ui/` (inputs de datos ya tipados, outputs de eventos, sin data-access dentro). El data-access (fetcher en resolver, composable en página) vive en `data-access/`. La lógica no trivial (mappers a opciones de ECharts, derivaciones) se extrae a ficheros puros (`*.options.ts`, `*.types.ts`) para poder testearla sin montar el componente. Este es el molde que heredarán VerdictScale/FairValueRange/SentimentMatrix (V3), PriceStudyChart (V4), DecisionFlow (V5), OmissionCostCard/AlphaBadge (V6), etc.

### Breakdown de V9

| Pieza | Responsabilidad | Datos | Notas de dataviz |
| --- | --- | --- | --- |
| `backtesting.page.ts` | Compone shell + 3 componentes; deriva `WorkbenchState`; parsea `params.report` | resolver + composable | default export routed |
| `monotonicity-chart` | Barras por cubo de veredicto de un horizonte | `BacktestMetricsReport.bucketMeans` (orden `VERDICT_ORDER`) | ECharts vía `<aurora-chart>`; rampa `destructive→muted→success` (color semántico, NO `--chart-*`); valores mono encima; badge «Monotónica»/«No monotónica» de `isMonotonic`; metadatos `engine {engineVersion} · n={Σ n} · años` |
| `spread-microbars` | Spread Q5−Q1 por subperíodo | derivado de `subperiodStability[]` | microbarras + valor pp mono; lectura honesta del texto |
| `engine-version-table` | Comparativa de engine_versions | lista de backtest-runs agrupada por `engineVersion` | tabla `hlm-table`; mejor valor en `--success` 600; badge «vX.Y en producción desde…» |
| `monotonicity-chart.options.ts` | Builder puro `bucketMeans → EChartsCoreOption` | — | testeable sin DOM; la rampa semántica se resuelve con tokens del host, no hex |

## Decision 6 — i18n

Siguiendo la skill `transloco-i18n`:

- **Scope de vista `gap-finder` (lazy)**: nuevo `frontend/public/i18n/gap-finder/{es,en}.json` con las etiquetas de la vista V9 (títulos, badges «Monotónica»/«No monotónica», encabezados de tabla, lecturas, textos de los 5 estados del shell). Se carga con `provideTranslocoScope('gap-finder')` en `backtesting.page.ts`; los componentes hoja usan el directivo `*transloco`; el shell (que envuelve `<ng-content>`) usa `inject(TranslocoService).translate()` en la clase (RULE 1: nunca `*transloco` sobre elementos con `<ng-content>`).
- **Scope `navigation` (eager)**: añadir `ValuationGapFinder` y `Backtesting` a `frontend/public/i18n/navigation/{es,en}.json` para el grupo/ítem del sidebar (ya existe `GapFinder`, que deja de usarse en el menú pero se conserva por las rutas CRUD por URL).

Idioma UI: español (default), formatos es-ES; divisa siempre indicada donde aplique (en V9 los valores son retornos/pp, no divisa).

## Alternatives considered (breves)

- **Dominio frontend aparte (`domains/gap-finder/`)** en vez de subárbol dentro del BC: descartado — rompe la cohesión con el config GraphQL generado y complica el barrel/import; el subárbol dentro del BC es más simple y el swap de nav es trivial.
- **Editar `gap-finder.navigation.ts` generado** para meter el workbench: descartado — es shadow-editing frágil (regen lo pisa/deja `.origin`) y mezcla CRUD con analista; HR-CODEGEN-001 lo permite pero HR-MODES-001 + cohesión favorecen el subárbol hand-authored + swap en el composition root.
- **Exponer un campo GraphQL tipado `report`** en backend: descartado por el technical check — `params: JSON` ya sirve el dato; un campo tipado sería trabajo de backend + TDD sin beneficio (el tipo espejo TS cubre la seguridad de tipos en el consumidor). Si en el futuro varias vistas consumen subcampos del report con subselección, se reconsidera en su propia change.
