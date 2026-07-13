# decisions-view Specification

## Purpose
TBD - created by archiving change add-gap-finder-decisions-watchlist. Update Purpose after archive.
## Requirements

### Requirement: V5 page composes DecisionFlow, watchlist grid and positions table

The workbench SHALL gain a "Decisiones y watchlist" page at `/gap-finder/workbench/decisions` and `/gap-finder/workbench/decisions/:studyId`, composed per the workbench conventions (PageHeader icon+title+subtitle with `lucideListChecks`, `WorkbenchPageShell` with the five mandatory states, `WorkbenchCard` chrome, `listContainerClass`, transloco scope `gap-finder`, es-ES formatting, numeric data in mono/tabular-nums, «sin dato» chip as a first-class state — never a 0 or an empty cell). The page owns translated strings and derivations; child components are dumb renderers. With `:studyId` present, the DecisionFlow card renders anchored to that study (context line: ticker, report date, verdict, base, live price); without it, a hint replaces the flow and watchlist + positions still render. Snapshot rows flagged degraded MUST surface the degraded page state.

#### Scenario: Bare route hides the flow but shows surveillance

- **WHEN** the user navigates to `/gap-finder/workbench/decisions` with no study context
- **THEN** the DecisionFlow is replaced by a hint to open a report and decide, while the watchlist grid and positions table render normally

### Requirement: DecisionFlow gates confirmation per outcome branch

The DecisionFlow card SHALL present three mutually exclusive outcome buttons (Descartar / Esperar / Entrar — Entrar's label in green; the selected card highlighted) opening one inline panel each, with Confirmar disabled until the branch validates: comment is ALWAYS required (BR-GAPFINDER-001); Descartar additionally requires a discard category (six schema values); Esperar requires waitKind — a valid interest range (low < high) for VALUATION or a timing rationale for TIMING; Entrar requires entry price > 0 and quantity > 0 and notes that kill criteria pass to automatic surveillance. Kill-criteria rows are editable in the Esperar and Entrar branches ({criterion, auto, and metric/threshold/direction only when auto}). Confirming fires the single `gapFinderRecordDecision` mutation and refreshes the snapshot.

#### Scenario: Confirmar gated on discard branch

- **WHEN** the Descartar panel is open with a category selected but an empty comment
- **THEN** Confirmar is disabled, and it enables only when a non-empty comment is also provided

#### Scenario: Invalid range blocks the wait branch

- **WHEN** the Esperar panel has waitKind VALUATION and a range whose low is not lower than high
- **THEN** Confirmar remains disabled

### Requirement: Watchlist renders as evaluated cards

The watchlist SHALL render as a card grid (`auto-fit minmax(300px,1fr)`) of active items, each card showing: mono ticker, days waiting (derived from the item's creation date), an «En rango» (success) / «Fuera de rango» (muted) badge — or sin-dato when no range applies or the quote is missing —, a range mini-track with the live price marker and mono label, the range/distance row, kill-criteria dots (green OK / amber TRIGGERED / neutral for MANUAL and UNMEASURABLE) with text, and an archive action that uses the generated watchlist-item update mutation (no new endpoint).

#### Scenario: Timing wait shows no range as sin-dato

- **WHEN** a watched decision is a TIMING wait with no interest range
- **THEN** the card renders the range area as sin-dato instead of fabricating a band, and only kill-criteria and earnings signals apply

### Requirement: Positions table exposes latent P/L and a six-reason close flow

The open-positions table SHALL follow the established paginated data-table pattern with columns: mono ticker, entry (price × quantity, mono), current price, latent P/L (percentage weight-600 colored success/destructive plus muted absolute; sin-dato when the quote is missing), kill-criteria dots with summary, and a «Cerrar posición» row action opening an inline panel with the ExitReasonPicker offering ALL SIX schema exit reasons (THESIS_FULFILLED, KILL_CRITERION, STOP, BETTER_OPPORTUNITY, MISTAKE_ADMITTED, LIQUIDITY_NEED — the schema wins over the five-reason mockup) plus exit price, Confirmar/Cancelar, firing `gapFinderClosePosition` on confirm.

#### Scenario: Exit reasons render six options

- **WHEN** the close panel opens for an open position
- **THEN** the ExitReasonPicker lists exactly the six schema exit reasons, each with its Spanish label

### Requirement: Report page cross-links into the decision flow

The V3 report page SHALL gain a «Decidir» header action (calque of the existing «Evolución» button) navigating to `/gap-finder/workbench/decisions/:studyId` for the study being read, and the workbench sidebar SHALL gain a «Decisiones y watchlist» item (icon `lucideListChecks`, placed after Informe) gated by `gapFinder.judgment.access`, with es/en i18n keys added to the `gap-finder` scope.

#### Scenario: Decidir navigates with study context

- **WHEN** the user presses «Decidir» on the report page of study S
- **THEN** the app navigates to the decisions page with S as route param and the DecisionFlow renders anchored to S
