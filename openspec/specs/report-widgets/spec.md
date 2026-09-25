# report-widgets Specification

## Purpose

Report widgets let a user place on the dashboard a tile that consumes the data of a report they
already see in the reporting catalog — one value, a series or a top-N table — with relative-period
filters, using only what the report returns and failing visibly when the report or its
configuration no longer fits.

## Requirements

### Requirement: Three report widgets published by the reporting area

The reporting frontend area SHALL publish three widgets through the widget registry — Value,
Series and Table — each declaring a config contract (version, validation, editor). The dashboard
MUST NOT import any reporting code to host them. Each widget MUST be gated by the permission that
guards report execution (`reporting.report.get`), and MUST be listed under the catalog tab that
matches its shape (Value under KPIs, Series under charts, Table under tables).

#### Scenario: Account with report access sees the widgets

- **WHEN** an account holding `reporting.report.get` opens the widget catalog
- **THEN** the Value, Series and Table report widgets are listed under their tabs

#### Scenario: Account without report access does not see them

- **WHEN** an account without `reporting.report.get` opens the widget catalog
- **THEN** none of the three report widgets is listed

### Requirement: Report widget configuration shape

A report widget configuration SHALL be the value `{ version, reportId, filters, mapping }`:
`version` is the contract version it was written for, `reportId` is the id of the report to
execute, `filters` maps a cube filter key to a relative period, and `mapping` is the only part
specific to the widget's visualization. The configuration MUST NOT contain a sort, a fixed date,
a cube key or a selection.

#### Scenario: Configuration written by the editor

- **WHEN** the user confirms the editor of a Series widget over report R with a "last 3 months" period on filter `createdAt`
- **THEN** the stored configuration is `{ version: <current>, reportId: R, filters: { createdAt: { mode: 'rolling', amount: 3, unit: 'month' } }, mapping: { … } }` with no other top-level key

### Requirement: The editor picks reports from the user's catalog

The configuration editor SHALL offer as report choices exactly the reports the account sees in the
reporting catalog, and MUST NOT accept a report id typed as free text. Choosing a report MUST load
the columns that report returns and the date filters its cube declares, so the rest of the editor
offers only those.

#### Scenario: Picker lists the catalog

- **WHEN** the editor opens for an account whose catalog contains reports R1 and R2
- **THEN** the report picker offers R1 and R2 and nothing else

#### Scenario: A report outside the catalog cannot be chosen

- **WHEN** a report exists that the account does not see in its catalog
- **THEN** the picker does not offer it and there is no way to enter its id by hand

### Requirement: The editor offers only the columns the report returns

The editor SHALL build every column choice from the column metadata the chosen report returns,
never from free text, and MUST enforce each role where the visualization requires it: the Series
X axis MUST be a dimension column and every Series Y column MUST be a measure column; Value and
Table columns MAY be of either role. The editor MUST NOT let the user confirm a configuration that
its widget's validation rejects.

#### Scenario: Series axes respect column roles

- **WHEN** the chosen report returns dimension `month` and measures `billed` and `orders`
- **THEN** the Series X-axis choice offers only `month` and the Y-axis choice offers only `billed` and `orders`

#### Scenario: Confirm is blocked for an incomplete configuration

- **WHEN** the user has chosen a report for a Table widget but no column
- **THEN** the editor does not allow confirming

### Requirement: Filters are the cube's declared date filters with relative periods

The editor SHALL offer a period only for the date filters the report's cube declares, and every
period MUST be relative. A relative period is either `{ mode: 'rolling', amount, unit }` (the last
`amount` units up to now) or `{ mode: 'calendar', unit, offset }` where `offset: 0` is the current
period to date and `offset: -1` is the previous complete period; `unit` is one of `day`, `week`,
`month`, `quarter` or `year`. A filter left without a period MUST NOT be sent, so the report's
stored default for it applies (BR-REPORT-008). Fixed dates MUST NOT be offered.

#### Scenario: Report with a declared date filter

- **WHEN** the chosen report's cube declares the date filter `createdAt`
- **THEN** the editor offers a rolling or calendar period for `createdAt`, and nothing for keys the cube does not declare

#### Scenario: Report without declared filters

- **WHEN** the chosen report's cube declares no filter
- **THEN** the editor offers no period and the widget executes the report with its stored defaults only

### Requirement: Relative periods resolve at every execution in the user's timezone

A relative period SHALL be resolved at every execution — never stored resolved — into an absolute
half-open interval `[from, to)` computed in the user's own timezone, and sent as a `within` filter
on its cube filter key (BR-REPORT-006). Weeks MUST start on Monday. A rolling period MUST end at
the current instant and start `amount` units earlier, counted on the calendar (months, quarters and
years by calendar arithmetic, not by a fixed number of milliseconds). A calendar period with
`offset: 0` MUST start at the local start of the current unit and end at the current instant; with
`offset: -1` it MUST cover the whole previous unit, from its local start to the local start of the
current unit. The resolution MUST be a pure function of the period and the current instant.

#### Scenario: Rolling last 7 days

- **WHEN** the period is `{ mode: 'rolling', amount: 7, unit: 'day' }` and now is Wednesday 2026-09-23 15:00 local
- **THEN** `from` is 2026-09-16 15:00 local and `to` is 2026-09-23 15:00 local

#### Scenario: Current week to date starts on Monday

- **WHEN** the period is `{ mode: 'calendar', unit: 'week', offset: 0 }` and now is Wednesday 2026-09-23 15:00 local
- **THEN** `from` is Monday 2026-09-21 00:00 local and `to` is 2026-09-23 15:00 local

#### Scenario: Previous complete month

- **WHEN** the period is `{ mode: 'calendar', unit: 'month', offset: -1 }` and now is 2026-09-23 local
- **THEN** `from` is 2026-08-01 00:00 local and `to` is 2026-09-01 00:00 local

#### Scenario: Previous complete quarter across a year boundary

- **WHEN** the period is `{ mode: 'calendar', unit: 'quarter', offset: -1 }` and now is 2027-02-10 local
- **THEN** `from` is 2026-10-01 00:00 local and `to` is 2027-01-01 00:00 local

#### Scenario: Resolved again on refresh

- **WHEN** a widget with a rolling period is refreshed an hour after its first execution
- **THEN** the interval sent on refresh ends at the new current instant, not the old one

### Requirement: Report widgets execute the report by id and consume its result

A report widget SHALL obtain its data by executing its configured `reportId` through the existing
report execution, sending only the resolved period filters and no sort, and MUST render only from
the `columns` and `rows` that execution returns — it MUST NOT choose dimensions or measures of its
own. Row order MUST be the report's own default order; the widget adds no ordering and no
protection against the report author changing it. Each widget MUST be refreshable: a refresh
re-resolves the periods and re-executes.

#### Scenario: Widget renders from the execution result

- **WHEN** a Table widget configured with report R and columns `customer` and `billed` is rendered
- **THEN** it executes `{ reportId: R, filters: <resolved periods> }` with no sort and shows the `customer` and `billed` values of the returned rows

#### Scenario: Widget refresh re-executes

- **WHEN** the user clicks the tile's refresh control on a report widget
- **THEN** the widget re-resolves its periods and executes the report again

### Requirement: Value widget shows one row and an optional previous-period delta

The Value widget SHALL show the values of the chosen columns (one or more) of one row of the
result, chosen by a row index that defaults to the first row. When the configuration enables the
comparison and at least one period is configured, the widget MUST execute the same report a second
time with every period shifted back one period — a rolling period moves to the same length
immediately before it; a calendar period moves one more `offset` back — and MUST show, for each
chosen measure column, the change against that execution as a percentage. A row index beyond the
returned rows MUST show an empty value state, not an error. The comparison MUST NOT be offered when
no period is configured, and a zero previous value MUST show no percentage rather than an infinite
one.

#### Scenario: Customer and billed amount of the first row

- **WHEN** a Value widget is configured with columns `customer` and `billed` and the default row index
- **THEN** it shows the `customer` and `billed` values of the first returned row

#### Scenario: Comparison with the previous rolling period

- **WHEN** the comparison is enabled with a rolling 30-day period, and the current execution returns `billed = 120` while the shifted execution returns `billed = 100`
- **THEN** the widget shows `billed` 120 with a delta of +20 %

#### Scenario: Calendar comparison moves one period back

- **WHEN** the comparison is enabled with `{ mode: 'calendar', unit: 'month', offset: -1 }`
- **THEN** the second execution uses `{ mode: 'calendar', unit: 'month', offset: -2 }`

#### Scenario: Row index beyond the result

- **WHEN** the configured row index is 3 and the report returns 2 rows
- **THEN** the widget shows its empty value state

### Requirement: Series widget plots measures over a dimension

The Series widget SHALL plot, over the chosen dimension column on the X axis, one series per chosen
measure column, as a line chart or a bar chart according to its configuration, in the order of the
returned rows.

#### Scenario: Two measures as bars

- **WHEN** a Series widget is configured with X `month`, Y `billed` and `orders`, and `chartType: 'bar'`
- **THEN** it renders a bar chart with one category per returned `month` and one series each for `billed` and `orders`

### Requirement: Table widget shows the top N rows of chosen columns

The Table widget SHALL show the chosen subset of the report's columns for at most the first N
returned rows, with the same column rendering the report viewer uses for that report, and no
in-tile sort, filter or pagination.

#### Scenario: Top 5 of a larger result

- **WHEN** a Table widget is configured with N = 5 and columns `customer` and `billed`, and the report returns 40 rows
- **THEN** the tile shows the first 5 rows and only the `customer` and `billed` columns

### Requirement: An invalid configuration renders no data

A report widget SHALL show no data and a "configuration out of date" state with a "Reconfigure"
action whenever its configuration no longer fits, detected at two points: before executing, a
structural check of the configuration against its contract's current version and shape (a failure
here MUST prevent the execution); after executing and before rendering, a check that every mapped
column is still returned with the role the visualization requires. The widget MUST NOT query the
report catalog at render time: report visibility, cube permissions and filter keys are checked by
the execution itself. There MUST be no silent fallback (no default report, no substitute column,
no dropped filter).

#### Scenario: Configuration of an older version

- **WHEN** a stored configuration has `version: 1` and the widget's contract is now at version 2
- **THEN** the widget does not execute the report and shows "configuration out of date" with "Reconfigure"

#### Scenario: Mapped column no longer returned

- **WHEN** a Series widget maps Y to `orders` and the report no longer returns an `orders` column
- **THEN** the widget shows "configuration out of date" with "Reconfigure" and renders no chart

#### Scenario: No catalog lookup at render

- **WHEN** a configured report widget renders or refreshes
- **THEN** it issues the report execution (and, with comparison, the shifted execution) and no catalog query

### Requirement: Execution failures are shown, never hidden

A report widget SHALL show a visible error state, distinct from "configuration out of date", when
execution fails because the report is not found or no longer visible to the account
(BR-REPORT-007), because the account lacks the cube's permission, or because the result exceeds
the row cap (BR-REPORT-003). Any other execution rejection — including the engine's selection
validation refusing a filter key the cube no longer declares (BR-REPORT-006) — MUST show the
generic visible error state. The execution's own visibility check is what keeps a report the
account no longer sees from running for that account; the widget adds no check of its own and
shows the not-found as a "report unavailable" state.

#### Scenario: Report the user no longer sees

- **WHEN** a widget's configured report stops being visible to the account (another owner's private report, another tenant, or deleted)
- **THEN** the execution rejects it with not-found, no report data is returned, and the widget shows the "report unavailable" error state

#### Scenario: Missing cube permission

- **WHEN** execution fails with a forbidden error
- **THEN** the widget shows a visible "not allowed" error state and renders no data

#### Scenario: Filter no longer declared by the cube

- **WHEN** a configuration sets a period on `createdAt`, the report's cube no longer declares that filter, and the execution rejects the selection
- **THEN** the widget shows the generic visible error state and renders no data

#### Scenario: Result too large

- **WHEN** execution returns the too-large sentinel
- **THEN** the widget shows a visible "result too large" state and renders no data

### Requirement: A report widget links to the report in the catalog

Every report widget SHALL offer a link that opens the reporting catalog with its configured report
selected (`/reporting?reportId=<reportId>`). The link MUST NOT carry the widget's period, filters
or mapping.

#### Scenario: Opening the report from the widget

- **WHEN** the user clicks the link of a widget configured with report R
- **THEN** the application navigates to `/reporting?reportId=R` and the catalog opens with R selected
