# Spec Delta

## MODIFIED Requirements

### Requirement: The working state SHALL be serializable to URL parameters

The working state of a list (search, sort, page, size, filter) SHALL map to the URL query params `search`, `sort`, `page`, `size` and `filter`. `sort` is a column key, prefixed by `-` for descending. `page` is a zero-based integer. `size` is one of the table's page-size options. The param `view` SHALL carry the id of the active view (capability `data-table-views-manager`) when the application has a views store and a stored view is active; it marks the active view and never changes the search, sort, page, size or filter that the other params carry. Without a views store, `view` MUST be accepted without error and MUST have no effect.

#### Scenario: Readable params

- **WHEN** the user searches `acme`, sorts by `createdAt` descending and goes to page 2 with 20 rows
- **THEN** the URL query contains `search=acme&sort=-createdAt&page=2&size=20`

#### Scenario: Default values are not required

- **WHEN** the working state equals the defaults (no search, default sort, page 0, default size, no filter) and «Vista predeterminada» is active
- **THEN** the URL carries none of these params and no `view`

#### Scenario: Active view in the URL

- **GIVEN** an application with a views store
- **WHEN** the user chooses the stored view `A`
- **THEN** the URL carries `view=<id of A>` beside the filter and sort the view applied

#### Scenario: The view param does not apply a state by itself

- **GIVEN** an application with a views store
- **WHEN** the list is opened with `?view=<id of A>` and no `filter` or `sort`
- **THEN** the list applies no filter and the default sort, `A` is marked active, and the selector marks it as modified if `A` holds a filter or a sort

#### Scenario: Reserved view param is inert

- **GIVEN** an application without a views store
- **WHEN** the list is opened with `?view=anything`
- **THEN** the table state and the notice area are unaffected by the `view` param

### Requirement: Entering a list with no params SHALL restore the last state of that table

The last URL working state of each route-owning table, `view` included, SHALL be copied to `sessionStorage` under a key built from its `tableId`, so it lives only as long as the browser tab session. Entering the list with none of the working-state params present MUST restore that copy into the table and the URL. With no params and no copy (a new session), the list MUST start from the account's active view: its filter and sort through the parser and its column layout through the column state, and no search; with «Vista predeterminada» active or no active view, from the defaults and the list's declared columns. Column changes the user makes by hand (visibility, order, pinning) live only in the browser tab session, like the search, the page, the manual filter and the sort: only the active view travels across sessions and devices. A reload with params keeps the state in the URL.

#### Scenario: Return from the sidebar

- **WHEN** the user filters `iam.tag.list`, navigates elsewhere, then opens the list again from the sidebar with no query params in the same session
- **THEN** the search, sort, page, size, filter and active view of the previous visit are applied and written to the URL

#### Scenario: Reload keeps the state

- **WHEN** the user reloads the browser on `/iam/tag?search=acme&sort=-createdAt&page=2`
- **THEN** the table shows the same search, sort and page

#### Scenario: Explicit params win over the copy

- **WHEN** the list is opened with `?search=beta` and a stored copy has `search=acme`
- **THEN** the table uses `beta`, and the stored copy is updated to the new state

#### Scenario: Copies are per table

- **WHEN** two tables with different `tableId` store their state
- **THEN** each is stored under its own key and restoring one does not affect the other

#### Scenario: A new session forgets the search

- **GIVEN** the user searched `acme` in `iam.tag.list` and closed the browser
- **WHEN** the user opens `iam.tag.list` from the sidebar days later
- **THEN** no search is applied

#### Scenario: A new session starts from the active view

- **GIVEN** an application with the `tools` package and an account whose active view of `iam.tag.list` is `A`, with a filter, a sort and a column layout
- **WHEN** the user opens `iam.tag.list` with no params in a new session, on any device
- **THEN** the first and only fetch uses `A`'s filter and sort, page 0 and no search; the columns follow `A`'s column layout; the URL carries `view=<id of A>`

#### Scenario: A new session without an active view

- **WHEN** the user opens a list with no params in a new session and no view is active
- **THEN** the first fetch uses page 0, the default sort, no filter and no search, and the columns are the list's declared columns

#### Scenario: A shared link wins over the active view

- **GIVEN** an account whose active view of `iam.tag.list` is `A`
- **WHEN** the user opens a link to `iam.tag.list` carrying a `filter` in a new session
- **THEN** the link's filter is applied and `A`'s filter is not

#### Scenario: A shared link names a view the recipient cannot see

- **GIVEN** a link carrying `view=<id>`, `filter` and `sort`, where `<id>` is not among the views visible to the recipient and is neither the recipient's active view on the server nor a view the recipient chose in this session
- **WHEN** the recipient opens the link
- **THEN** the link's filter and sort apply, `view` is dropped from the URL, no notice is shown, no extra fetch runs, and the recipient's active view on the server is untouched

#### Scenario: A new session with the default view active

- **GIVEN** an account that customised the columns of `iam.tag.list` in an earlier session and whose active view is «Vista predeterminada»
- **WHEN** the user opens `iam.tag.list` with no params in a new session
- **THEN** the columns are the list's declared columns

#### Scenario: Manual column changes end with the session

- **GIVEN** the user hid a column of `iam.tag.list` while no view was active
- **WHEN** the user opens `iam.tag.list` from another device or in a new browser session
- **THEN** the hidden column is shown again, as the list declares it
