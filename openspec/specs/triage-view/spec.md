# triage-view Specification

## Purpose
TBD - created by archiving change add-gap-finder-triage-view. Update Purpose after archive.
## Requirements

### Requirement: Idea discard fields on the investment-idea schema

The `investment-idea` aggregate SHALL carry three nullable discard fields — `discardCategory` (enum: `TOO_EXPENSIVE`, `DONT_UNDERSTAND_BUSINESS`, `WEAK_MOAT`, `EXCESSIVE_DEBT`, `MACRO_TIMING`), `discardComment` (text), `discardedAt` (dateTime) — declared in `cliter/gap-finder/investment-idea.aurora.yaml` and propagated by `catalyst generate`. A discarded idea is defined by `discardedAt IS NOT NULL`; the three fields are `null` on an undiscarded idea. A discard is NOT a `decision` (BR-GAPFINDER-001 stays intact): it creates no `decision` row and requires no `study`.

#### Scenario: Fields are nullable and generated

- **WHEN** `catalyst generate` runs for `gap-finder/investment-idea` after the schema edit
- **THEN** `discardCategory`, `discardComment` and `discardedAt` exist as nullable columns/fields across the field-schema, drizzle schema, DTOs and GraphQL, and a new `GapFinderInvestmentIdeaDiscardCategoryEnum` is emitted

#### Scenario: No decision row is created on discard

- **WHEN** an idea is discarded
- **THEN** only the idea's own `discardCategory`/`discardComment`/`discardedAt` are written and no `decision` record is created, leaving BR-GAPFINDER-001 (decision.studyId NOT NULL, mandatory comment) untouched

### Requirement: Regeneration preserves the BC seed permissions

The regeneration SHALL NOT collapse or drop any seeded permission. After `catalyst generate` and the `.origin` audit, the six `gapFinder.investmentIdea.*` permissions (`access`, `get`, `create`, `update`, `upsert`, `delete`) MUST remain present in `backend/src/@app/gap-finder/gap-finder.seed.ts` with `roleIds: []` preserved and the `row_id` identity unchanged.

#### Scenario: Seed .origin is audited before acceptance

- **WHEN** the regeneration produces any `.origin` file for the seed
- **THEN** `catalyst origin diff` is inspected and the proposal is only accepted if no permission is dropped and `roleIds: []` is preserved; otherwise the `.origin` is rejected and the current seed kept

### Requirement: Triage inbox view lists pending ideas with an inline pre-screen

The workbench SHALL provide a hand-authored triage view at `frontend/src/app/domains/admin/apps/gap-finder/workbench/features/triage/`, reachable at `/gap-finder/workbench/triage`, that renders a paginated `au-data-table` of ideas where `isStudied = false AND deletedAt = null`, using `WorkbenchPageHeader` (icon `lucideInbox`) and `listContainerClass('standalone')` and MUST NOT use `WorkbenchPageShell` (list-screen convention). The actions column MUST be the FIRST column.

#### Scenario: List renders with header and no page-shell

- **WHEN** a user with `gapFinder.investmentIdea.access` opens `/gap-finder/workbench/triage`
- **THEN** the view renders a `WorkbenchPageHeader` (title/subtitle + `lucideInbox`) over a paginated `au-data-table`, without a `WorkbenchPageShell` wrapper, and the actions dropdown is the leftmost sticky column

#### Scenario: Studied ideas leave the inbox

- **WHEN** an idea has `isStudied = true`
- **THEN** it is absent from the triage list

### Requirement: Pre-screen is derived from already-ingested local data

The pre-screen columns (PER, FCF yield, debt traffic-light) SHALL be derived by joining `idea.ticker → company (by ticker) → latest study (by companyId, studyDate DESC)` using generated pagination queries, and MUST NOT trigger any per-idea external (FMP) fetch. The debt traffic-light MUST reuse `deriveDebtTrafficLight(netDebtEbitda, peerMedianNetDebtEbitda)`. A ticker with no company or no study MUST render a first-class `— sin dato` chip, never a fabricated zero.

#### Scenario: Studied ticker shows backed numbers

- **WHEN** an idea's ticker resolves to a company with at least one `study`
- **THEN** the row shows the latest study's `peTtm`, `fcfYield`, and the debt traffic-light computed from `netDebtEbitda` + `peerMedianNetDebtEbitda`

#### Scenario: Never-studied ticker shows "— sin dato"

- **WHEN** an idea's ticker has no matching company or no study
- **THEN** the pre-screen cells render the `— sin dato` chip and no external fetch is issued

### Requirement: Discard and restore use the generated update surface

Discard and restore SHALL be performed through the generated `gapFinderUpdateInvestmentIdeaById` mutation (`@Auth('gapFinder.investmentIdea.update')`), with NO new endpoint and NO new permission. Discard MUST be captured in a dialog requiring a category and a comment, with the Confirmar action disabled until both are provided. Restore MUST reset `discardCategory`, `discardComment` and `discardedAt` to `null`.

#### Scenario: Confirmar is gated until complete

- **WHEN** the discard dialog is open with an empty category or an empty comment
- **THEN** the Confirmar action is disabled, and it becomes enabled only when both a category and a non-empty comment are set

#### Scenario: Discarded row is de-emphasized and restorable

- **WHEN** an idea has `discardedAt IS NOT NULL`
- **THEN** its row renders de-emphasized (reduced opacity) with a "Descartada · <categoría>" chip next to the ticker and a "Restaurar" menu action that clears the three discard fields

### Requirement: Estudiar cross-links to the launch view prefilled with the ticker

The "Estudiar" row action SHALL mark the idea `isStudied = true` (via the generated update mutation) and navigate to `/gap-finder/workbench/launch?ticker=<ticker>&origin=IDEA`. The launch view MUST read the `ticker` and `origin` query params and seed the ticker input (triggering live validation) and set the launch origin to `IDEA` when `origin=IDEA` (default `MANUAL`).

#### Scenario: Launch is prefilled from the idea

- **WHEN** the user triggers "Estudiar" on an idea with ticker `AAPL`
- **THEN** the idea is marked `isStudied = true`, the launch view opens with `AAPL` seeded and validating, and a subsequent launch is sent with `origin = IDEA`

#### Scenario: Launch without query params is unchanged

- **WHEN** the launch view is opened directly without query params
- **THEN** it behaves as before (empty ticker, `origin = MANUAL`)

### Requirement: Header counter estimates the pending triage effort

The header SHALL show a counter "N pendientes · triaje estimado ~X min" where `N` counts ideas with `isStudied = false AND discardedAt = null AND deletedAt = null` and `X = round(N × MINUTOS_POR_IDEA)` with `MINUTOS_POR_IDEA` a documented UI constant (not a business rule). Discarded ideas MUST NOT count toward `N`.

#### Scenario: Discarded ideas are excluded from the count

- **WHEN** the list contains pending and discarded ideas
- **THEN** the counter's `N` reflects only the pending (undiscarded, unstudied) ideas and `X` scales linearly from `N`

### Requirement: The priority column is omitted (no fabricated signal)

The triage view SHALL NOT render a "Prioridad" column, because `investment-idea` has no priority field and the PRD defines no source for one. The default row ordering SHALL be `capturedAt DESC` (signal freshness), documented as an ordering, not surfaced as a priority number.

#### Scenario: No priority number is displayed

- **WHEN** the triage list renders
- **THEN** no priority number or micro-bar is shown, and rows are ordered by `capturedAt` descending
