# postmortem-view Specification

## Purpose
TBD - created by archiving change add-gap-finder-postmortem-review. Update Purpose after archive.
## Requirements

### Requirement: The V6 post-mortem view renders the analyst mirror

The frontend SHALL add a workbench view at `/gap-finder/workbench/postmortem` composed as a data view: `listContainerClass('standalone')` container → `au-workbench-page-header` (icon `lucideTelescope`, title, honest subtitle) → `WorkbenchPageShell` with the mandatory states (normal / loading / empty / error), fetching `gapFinderPostMortem` with `fetchPolicy: 'network-only'`. The page MUST own its strings and derives while its child cards stay dumb renderers, and the empty state MUST communicate "no matured horizons yet" without looking like an error.

#### Scenario: Empty post-mortem is not an error

- **WHEN** no decision has a matured horizon yet
- **THEN** the view shows an explicit empty state (no matured horizons) rather than an error state

### Requirement: Cards present the post-mortem honestly with sin-dato first class

The view SHALL render the handoff cards — OmissionCostCard (post-discard return by category), wait-efficacy card, P/L card with AlphaBadge, post-sale return, and hit-rate summary by baremo cube — using es-ES number formatting (`formatEsNumber`) with monospace tabular numerals. The AlphaBadge MUST show "— sin dato" whenever alpha is `null`, always naming the benchmark and currency; a metric with `null`/`n: 0` MUST render the sin-dato chip, never `0` or an empty cell.

#### Scenario: AlphaBadge shows sin-dato

- **WHEN** the P/L card receives a `null` alpha
- **THEN** the AlphaBadge renders "— sin dato" and does not render a numeric 0

#### Scenario: A category with no data renders no bar

- **WHEN** the OmissionCostCard receives a category with `n: 0`
- **THEN** it renders the sin-dato state for that category and draws no bar

### Requirement: Navigation is permission-gated and i18n has parity

The view SHALL be reachable from a workbench navigation entry gated by `gapFinder.judgment.access` (the reused judgment permission), and all new strings MUST exist in both `es` and `en` translation files under the `gap-finder` scope with full key parity.

#### Scenario: Nav entry hidden without permission

- **WHEN** a user lacks `gapFinder.judgment.access`
- **THEN** the "Post-mortem" navigation entry is not shown

#### Scenario: i18n parity holds

- **WHEN** a new post-mortem string is added to `es`
- **THEN** the same key exists in `en`

### Requirement: The V9 dashboard hit-rate lights up from the new source

The V9 backtesting dashboard hit-rate SHALL stop being hardcoded to `null` and instead consume the hit-rate-by-cube data that this change makes available (`gapFinderPostMortem` / `decision-review`), while still rendering "— sin dato" per cube when that cube has no matured reviews. This MUST be an additive change that does not alter the dashboard's existing contract.

#### Scenario: Hit-rate renders a value when data exists

- **WHEN** a baremo cube has a computed hit-rate from matured reviews
- **THEN** the V9 dashboard renders that value instead of "— sin dato"

#### Scenario: Hit-rate stays sin-dato when no reviews exist

- **WHEN** a baremo cube has no matured reviews
- **THEN** the V9 dashboard still renders "— sin dato" for that cube
