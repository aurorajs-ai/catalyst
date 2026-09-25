## MODIFIED Requirements

### Requirement: Client mode uses static data table; server mode uses paginated fetch adapter

The viewer SHALL choose its table mode from the `resultMode` carried by the selected catalog report — never from a default. When it is `'client'`, the viewer SHALL use the static (in-memory) mode of `au-data-table`, passing all rows at once and delegating pagination/sort to the frontend. When it is `'server'`, the viewer SHALL use the paginated mode and, on every page change or sort change, call `executeReport` with the report id, the new `pagination`, the current TanStack sorting state mapped one-to-one to `sort` (`{ id, desc }` per sorted column, no fallback column added), and the currently applied `filters`.

#### Scenario: Client mode does not re-fetch on page change

- **WHEN** the viewer is in client mode and the user navigates to page 2
- **THEN** no new network request is made; the data-table slices the in-memory rows

#### Scenario: Server mode re-fetches on page change

- **WHEN** the viewer is in server mode and the user navigates to page 2
- **THEN** the fetch adapter calls `executeReport` with `pagination.page = 2` and the new rows are rendered

#### Scenario: Server mode re-fetches on sort change

- **WHEN** the viewer is in server mode and the user clicks the `total_accounts` header to sort descending
- **THEN** the fetch adapter calls `executeReport` with `sort = [{ id: 'total_accounts', desc: true }]` and the page resets to 1

#### Scenario: Server mode keeps applied filters across page changes

- **WHEN** the viewer is in server mode, the user has applied a date-range filter, and then navigates to page 2
- **THEN** the `executeReport` call for page 2 carries the same filter

#### Scenario: Mode follows the catalog report

- **WHEN** the selected catalog report carries `resultMode: 'server'`
- **THEN** the viewer renders the paginated table mode

### Requirement: Generic filter form from FilterDescriptor array

The viewer SHALL render a filter bar from the `filterDescriptors` carried by the selected catalog report. Each descriptor specifies an `id`, a `label`, a `widget` and its allowed `operators`; the viewer MUST NOT hardcode any filter fields, and it renders nothing when the list is empty. The only widget is `dateRange`: two day pickers whose values are converted into instants in the user's own timezone — `from` is the local start of the picked "from" day and `to` is the local start of the day AFTER the picked "to" day — and emitted as `{ id, operator: 'within', value: { from, to } }` with both instants in ISO-8601 UTC form. A `dateRange` with either day empty emits no filter. Clicking "Apply" re-executes the report on the server with the emitted filters in BOTH result modes and resets the page to 1.

#### Scenario: Filter bar renders one control per FilterDescriptor

- **WHEN** a report provides one `dateRange` descriptor
- **THEN** the filter bar contains exactly one date-range control labelled with the descriptor's `label`

#### Scenario: Date range converts days to local-timezone instants

- **WHEN** a user in `Europe/Madrid` (UTC+2 in September) picks from `2026-09-01` to `2026-09-07` and clicks "Apply"
- **THEN** the emitted filter is `{ id, operator: 'within', value: { from: '2026-08-31T22:00:00.000Z', to: '2026-09-07T22:00:00.000Z' } }`

#### Scenario: Incomplete date range emits no filter

- **WHEN** the user fills only the "from" day and clicks "Apply"
- **THEN** no filter is emitted for that descriptor

#### Scenario: Applying filters triggers re-execution

- **WHEN** the viewer is in server mode, the user sets a filter value and clicks "Apply"
- **THEN** `executeReport` is called with the new filters and the page resets to 1

#### Scenario: Applying filters re-executes in client mode too

- **WHEN** the viewer is in client mode, the user sets a filter value and clicks "Apply"
- **THEN** `executeReport` is called with the new filters and the table is rebuilt from the returned rows, with the page reset to 1
