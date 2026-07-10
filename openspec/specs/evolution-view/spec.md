# evolution-view Specification

## Purpose
TBD - created by archiving change add-gap-finder-evolution-view. Update Purpose after archive.
## Requirements

### Requirement: Evolution route and navigation entry are added to the hand-authored workbench

The workbench SHALL expose an `evolution/:companyId` route rendering the V4 evolution view, plus an `evolution` (no id) route rendering a company selector, both added to the hand-authored `workbench.routes.ts` (no `@aurora-catalyst-generated` header). A single "Evolución del ticker" navigation item MUST be added to `workbench.navigation.ts` with icon `lucideChartLine` and `permission: gapFinder.company.get`, pointing at `/gap-finder/workbench/evolution`, and the `lucideChartLine` icon MUST be registered in `workbench-icons.providers.ts`.

#### Scenario: Evolution route renders for an existing company

- **WHEN** a user with `gapFinder.company.get` navigates to `/gap-finder/workbench/evolution/:companyId` with a valid company id
- **THEN** the evolution view renders for that company, and the route survives `catalyst generate` (the file carries no codegen header)

#### Scenario: Navigation item is permission-gated and honest

- **WHEN** the workbench navigation is filtered against the current session permissions
- **THEN** the "Evolución del ticker" item is visible only when the user holds `gapFinder.company.get`, and it is the only evolution entry added (no dead links to non-existent V1/V2/V5–V8 views)

### Requirement: The V3 report header "Evolución" button navigates to the company's evolution view

The V3 report page (`features/report/report.page.ts`) SHALL change its previously-disabled "Evolución" button into an active control that navigates to `/gap-finder/workbench/evolution/:companyId` using the report study's `companyId`. The "Exportar" button MUST remain a disabled placeholder (out of scope).

#### Scenario: Evolución button routes to the study's company

- **WHEN** the analyst clicks "Evolución" on a report whose study belongs to company `C`
- **THEN** the app navigates to `/gap-finder/workbench/evolution/C` (`study.companyId`), and the "Exportar" button stays disabled

### Requirement: The company selector lists companies and routes to their evolution view

The `evolution` (no id) route SHALL render a selector that pre-loads companies via `queryPaginate` reusing `COMPANY_LIST_CONFIG`, calqued 1:1 from the `report-selector` pattern (`usePaginatedDataTable`, an actions cell, `au-data-table` with search/pagination), each row showing ticker and name, and routing to `evolution/:companyId` on selection. The selector MUST reuse the generated `COMPANY_LIST_CONFIG` (no duplicated query/config) and MUST NOT introduce a new backend surface.

#### Scenario: Selecting a company opens its evolution view

- **WHEN** the selector activates and the user chooses a company row's "Ver evolución" action
- **THEN** the app navigates to `/gap-finder/workbench/evolution/:companyId` for that company's id

#### Scenario: No companies yet shows the empty state

- **WHEN** no companies exist
- **THEN** the selector renders the `WorkbenchPageShell` `empty` state, never an empty table or a fabricated row

### Requirement: The price series is fetched by companyId with a workbench-local query

The evolution view SHALL fetch the price series via `queryPaginate` against the already-exposed backend query `gapFinderPaginateHistoricalPrices`, using a narrow query object authored locally in the workbench (no frontend `historical-price` module is generated), with `where: { companyId: { eq } }`, `order: [{ field: 'priceDate', dir: 'asc' }]`, and a documented high limit constant (`EVOLUTION_PRICE_LIMIT` ≈ 2700, ~10 years of trading days, below the DSL `DEFAULT_MAX_LIMIT`). It MUST select `priceDate` and `close`, gate reads by the existing `gapFinder.historicalPrice.get` permission, and introduce no new backend field/query/permission.

#### Scenario: One call returns the full window ordered ascending

- **WHEN** the evolution resolver loads the price series for a company
- **THEN** it issues a single `queryPaginate` filtered by `companyId`, ordered by `priceDate` ascending, capped at `EVOLUTION_PRICE_LIMIT`, and no backend change is required

#### Scenario: Gaps are not fabricated

- **WHEN** a trading date has no ingested price for the company
- **THEN** that date is not drawn (the chart leaves a gap), and no close price is interpolated or fabricated (BR-GAPFINDER-014)

### Requirement: The price chart overlays study and decision markers as scatter series

The price chart SHALL render, via the reused `AuroraChart` (ECharts) wrapper WITHOUT modifying it, a `line` series of `close` over `priceDate` (with `sampling: 'lttb'`) plus TWO overlaid `scatter` series acting as markers: studies (`symbol: 'circle'`, colored by verdict using semantic tokens, label `S1..Sn` monospaced) positioned at `study.studyDate` × `study.price`; decisions (`symbol: 'diamond'`, `--foreground`, label "Entrada") positioned at the linked study's `studyDate` × `decision.priceAtDecision`. Semantic token colors MUST be resolved at runtime by the component (`getComputedStyle`) and passed already-resolved into a pure, DOM-free option builder; the earnings marker series MUST be omitted entirely (no data source) and never fabricated. The chart option builder and the study/decision marker mapping MUST be pure, testable functions.

#### Scenario: Study markers are verdict-colored circles

- **WHEN** the chart renders for a company with studies
- **THEN** each study is a circle at `[studyDate, price]` colored by its verdict (overvalued → destructive, fairly-valued → muted, undervalued → success), labeled `S1..Sn` in chronological order

#### Scenario: Decision markers anchor to the motivating study's date

- **WHEN** a decision with `priceAtDecision` is rendered
- **THEN** it is a diamond at `[study.studyDate, priceAtDecision]` of the study referenced by `decision.studyId`, labeled "Entrada" (point-in-time anchor, BR-GAPFINDER-001), never at "today"

#### Scenario: Earnings markers are omitted, not fabricated

- **WHEN** the chart renders
- **THEN** there is no earnings series (no data source exists), an honest i18n note states earnings markers lack a data source, and no earnings date is invented

#### Scenario: Marker colors follow theme changes

- **WHEN** the palette or dark-mode class on `<html>`/`<body>` changes
- **THEN** the component re-reads the semantic tokens and re-renders the markers with the active theme colors (the per-point `itemStyle.color` is not re-themed by the wrapper alone)

### Requirement: Decisions are filtered directly by the denormalized companyId

The evolution view SHALL fetch a company's decisions with a DIRECT `where: { companyId: { eq } }` predicate against `gapFinderPaginateDecisions` (reusing `DECISION_LIST_CONFIG`), using the denormalized `decision.companyId` FK, NOT a relation-nested `where` through `study`. It MUST request the `study` relation via `constraint` so `study.studyDate` is available to anchor each decision marker; if the nested `studyDate` is absent, it MUST fall back to cross-referencing the already-fetched studies by `decision.studyId`.

#### Scenario: Direct companyId filter returns the company's decisions

- **WHEN** the resolver loads decisions for a company
- **THEN** it filters by `companyId` directly (the denormalized FK), and the study relation is eager-loaded so each decision marker can anchor to its study's `studyDate`

### Requirement: The study comparator compares two studies with a signed delta column

The evolution view SHALL render a `StudyComparator` with two `hlm-select`s listing the company's studies (`studyDate` desc), defaulting to the two most recent, reusing the studies already fetched for the markers (no second query). The comparison table MUST show rows Veredicto, Valor base, Rango bear–bull, Precio en la fecha, and Sentimiento (rendered "— sin dato", Phase 6), plus a Δ column colored by sign and formatted es-ES via `formatEsNumber`. When the company has fewer than two studies, it MUST render an honest degraded/empty comparator state, never a table with fabricated cells. The delta math MUST be a pure, testable function.

#### Scenario: Defaults to the two most recent studies

- **WHEN** a company has two or more studies
- **THEN** the two selects default to the two newest (`studyDate` desc), and the table shows each row's values with a Δ (B − A) colored green/red/muted by sign

#### Scenario: Fewer than two studies degrades honestly

- **WHEN** a company has zero or one study
- **THEN** the comparator renders the degraded "nothing to compare" state, not a table with fabricated or zeroed cells

#### Scenario: A null metric yields a no-data delta

- **WHEN** one of the two studies has a `null` value for a numeric row (e.g. degraded `fairValueBase`)
- **THEN** that row's cell and its Δ render the "— sin dato" chip, never `0` or a fabricated number

### Requirement: The evolution view reuses the change 1/2 workbench foundations

The evolution page SHALL compose the existing `WorkbenchPageShell` (5 states), `WorkbenchCard`, `WorkbenchPageHeader` (required for the page header), `NullableValue` + `formatEsNumber` + `es-timestamp-format`, `listContainerClass('standalone')`, the `AuroraChart` wrapper (imported from the `@aurora/components/chart` sub-barrel), and the `report-selector`/`usePaginatedDataTable` pattern, and MUST NOT reinvent any of them. New domain components live locally under `workbench/ui/` (Solution mode — not promoted to `@aurora/components`), and configs are imported through the generated modules' public barrels (no deep imports).

#### Scenario: Page header uses WorkbenchPageHeader

- **WHEN** the evolution page renders
- **THEN** the page title/subtitle/icon are rendered by `WorkbenchPageHeader`, the chart host has an explicit height, and the page container uses `listContainerClass('standalone')`

#### Scenario: Five states derive from the load

- **WHEN** the company has no ingested price series and/or no studies
- **THEN** the page renders the `degraded` state (amber banner) with the affected cards in their own degraded state, and renders `empty`/`error`/`loading`/`normal` as derived from the resolver, never a blank canvas
