# report-verdict-header Specification

## Purpose
TBD - created by archiving change add-gap-finder-report-verdict-header. Update Purpose after archive.
## Requirements

### Requirement: Report route and navigation entry are added to the hand-authored workbench

The workbench SHALL expose a `report/:id` route rendering the V3 verdict header, plus a `report` (no id) route rendering a recent-studies selector, both added to the hand-authored `workbench.routes.ts` (no `@aurora-catalyst-generated` header). A single "Informe" navigation item MUST be added to `workbench.navigation.ts` with icon `lucideFileChartColumn` and `permission: gapFinder.study.get`, pointing at `/gap-finder/workbench/report`.

#### Scenario: Report route renders for an existing study

- **WHEN** a user with `gapFinder.study.get` navigates to `/gap-finder/workbench/report/:id` with a valid study id
- **THEN** the verdict header renders for that study, and the route survives `catalyst generate` (the file carries no codegen header)

#### Scenario: Navigation item is permission-gated and honest

- **WHEN** the workbench navigation is filtered against the current session permissions
- **THEN** the "Informe" item is visible only when the user holds `gapFinder.study.get`, and it is the only report entry added (no dead links to non-existent V1/V2/V4 views)

### Requirement: Study is fetched by id with the company relation eager-loaded

The report SHALL fetch its study through a route `ResolveFn` using a fetcher (`queryFindById` from `@aurora`) that reuses the generated `STUDY_DETAIL_CONFIG`, and MUST pass a `constraint` that includes the `company` relation. Passing the `company` sub-selection in the GraphQL field set alone is NOT sufficient to eager-load it; without the `constraint` include, `study.company` returns `null`.

#### Scenario: Company relation is present on the fetched study

- **WHEN** the report resolver fetches a study by id
- **THEN** the request carries a `constraint` that includes the `company` relation, and `study.company` (with `ticker`, `name`, `reportingCurrency`) is populated in the resolved data

#### Scenario: Reads reuse the existing permission

- **WHEN** the resolver queries the study
- **THEN** access is gated by the existing `gapFinder.study.get` permission and no new permission, endpoint, or GraphQL field is introduced

### Requirement: Recent-studies selector lists studies newest-first

The `report` (no id) route SHALL render a selector that pre-loads recent studies via `queryPaginate` reusing `STUDY_LIST_CONFIG`, ordered by `studyDate` descending, each row showing ticker, verdict and study date, and routing to `report/:id` on selection. The selector MUST request the `company` relation so the ticker/name are available.

#### Scenario: Selector lists newest studies first

- **WHEN** the selector route activates
- **THEN** the resolver fetches studies ordered `studyDate desc` (with the `company` relation) and renders them, and choosing one navigates to `/gap-finder/workbench/report/:id`

#### Scenario: No studies yet shows the empty state

- **WHEN** no studies exist
- **THEN** the selector renders the `WorkbenchPageShell` `empty` state (title, description, action), never an empty table or a fabricated row

### Requirement: VerdictScale renders the 5-level verdict with semantic color

The verdict header SHALL render a `VerdictScale` of five bars ordered from "Muy sobrevalorada" to "Muy infravalorada", with the bar matching `study.verdict` raised and colored semantically (`--destructive` for overvalued, `--success` for undervalued, `--muted` for the rest), and the verdict label plus margin-of-safety shown below. The verdict-to-index/color mapping MUST be a pure, testable function.

#### Scenario: Undervalued study raises the success-colored bar

- **WHEN** `study.verdict` is `UNDERVALUED` or `HIGHLY_UNDERVALUED`
- **THEN** the corresponding bar is the tallest and colored `--success`, and the label renders in that color

#### Scenario: Margin of safety renders through NullableValue

- **WHEN** `study.upsideBasePct` is `null`
- **THEN** the margin-of-safety renders the first-class "— sin dato" chip, never `0` or an empty cell

### Requirement: FairValueRange positions bear/base/bull and current price on a track

The verdict header SHALL render a `FairValueRange` track (gradient `--destructive → --muted → --success`) with bear/base/bull dots from `study.fairValueLow/Base/High`, a vertical `--primary` line at the current price (`study.price`), and an upside row (bear/base/bull %). The mapping of prices to track positions MUST be a pure function that clamps to the track bounds and handles a current price outside the bear–bull range. The currency label MUST come from `study.company.reportingCurrency`.

#### Scenario: Price above the bull value clamps to the track end

- **WHEN** `study.price` is greater than `study.fairValueHigh`
- **THEN** the price marker is clamped to the track's upper bound (not rendered off-canvas), and the position function returns a value within `[0, 100]`

#### Scenario: Missing fair-value range degrades honestly

- **WHEN** `study.fairValueLow/Base/High` are `null` (degraded study)
- **THEN** the track renders the "— sin dato" state instead of dots at fabricated positions

#### Scenario: Currency comes from the company relation

- **WHEN** the upside row and currency badge render
- **THEN** the currency shown is `study.company.reportingCurrency`

### Requirement: DebtTrafficLight classifies from the backed ratios with a double yardstick

The verdict header SHALL render a `DebtTrafficLight` from `study.netDebtEbitda` (absolute band) and `study.peerMedianNetDebtEbitda` (relative-to-peers yardstick), with the ratio shown as a light TraceableNumber. The classification MUST be a pure, testable function returning an absolute level and a relative position; a `null` `netDebtEbitda` MUST classify as unknown ("— sin dato"). `study.debtEquity` and `study.interestCoverage` MUST render as "— sin dato" (the engine persists them `null` today).

#### Scenario: Null net-debt/EBITDA classifies as unknown

- **WHEN** `study.netDebtEbitda` is `null`
- **THEN** the traffic light renders the unknown/"— sin dato" state, not a green (low) dot

#### Scenario: Above peer median flags the relative yardstick

- **WHEN** `study.netDebtEbitda` exceeds `study.peerMedianNetDebtEbitda` by more than the documented turn threshold
- **THEN** the relative yardstick reports "por encima" of peers, independent of the absolute band

#### Scenario: debtEquity and interestCoverage show no-data

- **WHEN** the debt block renders
- **THEN** `debtEquity` and `interestCoverage` render the "— sin dato" chip (never `0`), because the engine does not populate them today

### Requirement: Sentiment percentiles render as a first-class no-data state

The verdict header SHALL render the sentiment block (Corto 1m / Medio 6m / Largo 24m) entirely as the first-class "— sin dato" state, because `marketSentimentPct`, `sectorSentimentPct` and `assetSentimentPct` are `null` today (sentiment layer not built — ADR-005 / BR-GAPFINDER-012). The view MUST NOT fabricate a percentile, a bar, or a neutral signal.

#### Scenario: Sentiment block shows no-data, not zero

- **WHEN** the sentiment percentiles are `null`
- **THEN** the block renders the "— sin dato" row and no microbars, and the view never derives a sentiment signal that could influence the verdict presentation

### Requirement: Delta-vs-previous card renders the engine's coarse attribution

The verdict header SHALL render a "Δ vs estudio anterior" card from `study.fullReport.delta_vs_previous` (the persisted `StudyDeltaResult`), parsed through a narrow TypeScript mirror type without `as unknown as`. It MUST render the coarse dominant-cause label (`price` / `fundamentals` / `composition_changed`), plus `deltaScore`, `deltaUpsideBasePct` and the verdict transition — NOT a fabricated per-driver euro breakdown. The mapping of attribution and deltas to rendered labels/signs MUST be a pure, testable function.

#### Scenario: First study shows the no-previous state

- **WHEN** `delta_vs_previous.hasPrevious` is `false`
- **THEN** the card renders a "primer estudio de esta empresa" empty state, not zero deltas

#### Scenario: Peer-group change warns about comparability

- **WHEN** `delta_vs_previous.attribution` is `composition_changed` (`comparable: false`)
- **THEN** the card surfaces a comparability warning alongside the deltas, reflecting that the peer group changed

#### Scenario: Deltas are colored by sign

- **WHEN** `deltaScore` / `deltaUpsideBasePct` are present
- **THEN** they render as monospaced numbers colored by sign, and the dominant-cause label is shown

### Requirement: Header shows engine version and source badge from fullReport appendix

The verdict header SHALL show the engine version from `study.fullReport.appendix.engine_version` (there is NO dedicated column) and a SourceBadge "FMP · <timestamp>" where the timestamp comes from `study.fullReport.appendix.generated_at` (fallback `study.createdAt`) and the provider label is the static "FMP" (the only profile provider today). Both MUST render partially/honestly when the appendix fields are absent, never fabricated.

#### Scenario: Engine version read from the appendix

- **WHEN** the header renders for a study whose `fullReport.appendix.engine_version` is populated
- **THEN** the "engine vX.Y" badge shows that value (not read from a non-existent study column)

#### Scenario: Source timestamp falls back to createdAt

- **WHEN** `fullReport.appendix.generated_at` is absent
- **THEN** the SourceBadge timestamp falls back to `study.createdAt`, and the provider label remains the static "FMP"

### Requirement: The verdict header reuses the change-1 workbench foundations

The report page SHALL compose the existing `WorkbenchPageShell` (5 states), `WorkbenchCard`, `WorkbenchPageHeader` (required for the page header), `NullableValue` + `formatEsNumber`, and `listContainerClass('standalone')`, and MUST NOT reinvent any of them. New domain components live locally under `workbench/ui/` (Solution mode — not promoted to `@aurora/components`).

#### Scenario: Page header uses WorkbenchPageHeader

- **WHEN** the report page renders
- **THEN** the page title/subtitle/icon are rendered by `WorkbenchPageHeader`, and the page container uses `listContainerClass('standalone')`

#### Scenario: No-data chips reuse NullableValue

- **WHEN** any nullable metric renders as no-data
- **THEN** it renders through `NullableValue` (the "— sin dato" chip), not a bespoke empty rendering
