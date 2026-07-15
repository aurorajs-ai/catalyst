# ai-costs-analytics Specification

## Purpose
TBD - created by archiving change add-gap-finder-ai-costs-view. Update Purpose after archive.

## Requirements

### Requirement: A GraphQL query aggregates AI cost server-side behind a new read permission

The query `gapFinderAiCosts` SHALL be exposed behind `@Auth('gapFinder.aiCosts.access')` (a new read permission seeded with `roleIds: []` in a manually-maintained region of the gap-finder seed) and MUST aggregate the AI consumption server-side from the existing `ai_usage`, `ai_task_config` and `ai_price` aggregates — never composing generated CRUD paginate queries client-side. The handler MUST read via the generated `Get*Handler`s with a bounded `where`, delegating all arithmetic to pure aggregators, and MUST reuse `BudgetCheckService` as the single source of truth for the current-month spend and the monthly budget.

#### Scenario: The query returns aggregated cost data to a permitted user

- **WHEN** `gapFinderAiCosts` is queried by a user holding `gapFinder.aiCosts.access`
- **THEN** it returns the current-month spend and budget (from `BudgetCheckService`), the monthly stacked totals per provider, the mean cost per study with its month-over-month delta, and the per-task breakdown — all aggregated server-side

#### Scenario: The query is denied without the permission

- **WHEN** `gapFinderAiCosts` is queried without `gapFinder.aiCosts.access`
- **THEN** the request is rejected (401/403) and no cost data is returned

### Requirement: Month bucketing is UTC-consistent with the hard cap

The monthly aggregation SHALL bucket each `ai_usage` row by the UTC month of its `calledAt`, using the SAME month boundaries as `BudgetCheckService.computeMonthToDate` (`Date.UTC(year, month, 1)` … `Date.UTC(year, month + 1, 1)`), so the current-month spend in the stats row equals, to the cent, the latest month bar of the chart and the hard-cap month-to-date. The window MUST be bounded to a fixed number of recent months (`AI_COSTS_MONTHS_WINDOW`, default 6); a month within the window with no rows MUST yield a real `0` per provider (an existing month with no spend is data), never a fabricated gap.

#### Scenario: Current-month spend equals the hard-cap month-to-date

- **WHEN** the same set of `ai_usage` rows drives both `gapFinderAiCosts` and `BudgetCheckService.checkBudget`
- **THEN** the current-month spend returned by `gapFinderAiCosts` equals `checkBudget().monthToDateUsd` to the cent (same UTC boundaries, same exclusion of null costs)

#### Scenario: An empty month inside the window is a real zero

- **WHEN** a month inside the 6-month window has no `ai_usage` rows
- **THEN** that month appears on the axis with `0` spend per provider, not omitted and not sin-dato

### Requirement: Unpriced usage is excluded from sums but counted and surfaced

Every cost sum SHALL exclude rows whose `costUsd` is `null` (no active `ai_price` — BR-GAPFINDER-029 cost honesty), exactly as `BudgetCheckService` already does, and MUST additionally count those rows and expose an `unpricedCalls` figure per bucket (month/provider, task, and month total) so a null-priced call is never hidden and never coerced to `0`.

#### Scenario: A null-cost row is excluded from the sum but counted

- **WHEN** the month holds three `ai_usage` rows, one with `costUsd: null`
- **THEN** the month spend sums only the two priced rows, and `unpricedCalls` for that month reports `1`

#### Scenario: A null cost is never turned into a zero

- **WHEN** a task's usage is entirely unpriced (`costUsd: null` on every row)
- **THEN** that task reports `unpricedCalls > 0` with a spend of `0` from priced rows AND the view can state «N llamadas sin tarifa» — the spend is not a fabricated positive nor a silent zero

### Requirement: Mean cost per study and month-over-month delta are honest with sparse data

The mean cost per study SHALL be the current-month priced spend divided by the count of DISTINCT non-null `studyRunId` values among the current-month `ai_usage` rows; rows with a null `studyRunId` (usage outside a study run) MUST count toward spend but not toward the denominator, and a month with zero distinct study runs MUST yield a `null` mean (never a division by zero or a fabricated `0`). The month-over-month delta SHALL be `thisMonthMean − previousMonthMean`, and MUST be `null` when there is no previous month with data (fewer than two months of history, or a previous month with no study runs) — never a fabricated `+100%` or `0`.

#### Scenario: Mean excludes usage without a study run from the denominator

- **WHEN** the month has priced usage across two distinct `studyRunId`s plus some usage with a null `studyRunId`
- **THEN** the mean is the total priced spend divided by 2, and the null-run usage still contributes to the total spend

#### Scenario: Delta is sin-dato with under two months of data

- **WHEN** only the current month has any `ai_usage` rows
- **THEN** the mean cost per study is returned for the current month and the month-over-month delta is `null` (sin-dato), not `0` and not `+100%`

### Requirement: The per-task breakdown joins task config with usage and offers priced models

The per-task breakdown SHALL return, for each `ai_task_config`, its current `provider`/`model`, its current-month cost, its unit cost (month cost divided by call count), its `unpricedCalls`, and the list of available models derived from the DISTINCT `(provider, model)` rows of `ai_price` (the tariff is the catalogue of priced models). A task with no usage this month MUST report a real `0` cost and a `null` unit cost honestly, and when `ai_price` is empty the available-models list MUST contain only the task's current model (never a fabricated alternative).

#### Scenario: A task with usage reports cost and priced model options

- **WHEN** a task «narrative» has 10 priced calls this month and `ai_price` holds two distinct `(provider, model)` rows
- **THEN** its breakdown reports the month cost, the unit cost (cost ÷ 10), its current provider/model, and the two priced models as options

#### Scenario: An unused task reports honest zero and sin-dato unit cost

- **WHEN** a configured task has no `ai_usage` rows this month
- **THEN** its month cost is `0` and its unit cost is `null` (sin-dato), never a fabricated unit cost
