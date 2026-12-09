# data-table-working-state Specification

## Purpose
Defines the stable identity of a data table (`tableId`), the serializable working state of a list (search, sort, page, size, filter), its URL codec, its per-table localStorage copy and the strict allow-list parser that validates any externally supplied state before it reaches the table or the backend.

## Requirements

### Requirement: Every table SHALL declare a stable tableId

Every data table that persists state (it mounts `au-column-toggle` or binds its working state) SHALL declare a `tableId` with the format `<bc>.<module>.<variant>[.<dataKey>]`, with `<bc>` and `<module>` in camelCase like the permission names. `<variant>` distinguishes tables of one module. The optional `<dataKey>` comes from data, only for a table whose columns depend on a record. The id MUST NOT depend on the URL or router state.

#### Scenario: Main list id

- **WHEN** the IAM `tag` module declares its main list
- **THEN** its `tableId` is `iam.tag.list`

#### Scenario: Two tables on one route

- **WHEN** a detail route renders two lists that each mount a column toggle
- **THEN** each table has a distinct `tableId` (e.g. `businessPartnerPortal.legalEntityContact.list` and `businessPartnerPortal.legalEntityExtractionField.list`, both embedded in the legal entity detail)

#### Scenario: Permission derivation

- **WHEN** the `tableId` is `businessPartnerPortal.businessPartner.list`, or `reporting.report.viewer.<reportId>` with a data key
- **THEN** the first two segments followed by `get` yield the existing permission name (`businessPartnerPortal.businessPartner.get`, `reporting.report.get`), whatever follows the second segment

#### Scenario: No table falls back to an empty id

- **WHEN** any list component renders `au-column-toggle`, whether generated (the generator emits the id, see `frontend-module-generator`) or hand-written (it declares its own id)
- **THEN** the `tableId` it passes is a non-empty string matching `<bc>.<module>.<variant>[.<dataKey>]`

#### Scenario: Report viewer tables keyed by report

- **WHEN** the report viewer renders report `A` and, later, report `B`, whose columns differ
- **THEN** their `tableId`s are `reporting.report.viewer.<idOfA>` and `reporting.report.viewer.<idOfB>`, the data key comes from the report record and not from the URL, and each report's column layout is stored under its own key without affecting the other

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

### Requirement: The filter param SHALL encode a compact JSON tree in base64url

The `filter` param SHALL be the base64url encoding of a JSON tree. A node is `{"and":[...]}`, `{"or":[...]}` or a leaf `{"c":<columnKey>,"o":<operator>,"v":<value>}`, where `v` is a string or an array of strings. A range is one leaf with `"o":"between"` and `"v":[<from>,<to>]`, where an empty string is an open bound; a list (`in`, `notIn`, `overlap`) is one leaf with an array of strings. The maximum depth is 2 (root group plus one level of subgroups). The tree stores UI intent (e.g. `contains`, `equals`, `between`), never the translated Query DSL `where`. The filter UI produces a root `and` or `or` group whose children are leaves or subgroups.

#### Scenario: Flat filter list encoding

- **WHEN** a tree with two leaves in a root `and` group, `{"and":[{"c":"name","o":"contains","v":"acme"},{"c":"code","o":"equals","v":"A-1"}]}`, is encoded
- **THEN** `filter` is a base64url string that decodes to the same tree; the codec does not interpret the operator or the value

#### Scenario: Round trip

- **WHEN** a valid tree is encoded and then parsed against the same table metadata
- **THEN** the parsed result equals the original tree

#### Scenario: Depth limit

- **WHEN** the decoded tree nests a group inside a group inside a group
- **THEN** the parser rejects the filter as exceeding the maximum depth

#### Scenario: Range and list leaves

- **WHEN** a tree holds the leaves `{"c":"amount","o":"between","v":["10",""]}` and `{"c":"status","o":"in","v":["open","paid"]}`
- **THEN** it encodes and decodes to the same tree, with the array values unchanged and the empty string kept as the open bound

#### Scenario: Or group with a subgroup

- **WHEN** the tree is `{"and":[{"c":"name","o":"contains","v":"a"},{"or":[{"c":"code","o":"equals","v":"1"},{"c":"code","o":"equals","v":"2"}]}]}`
- **THEN** it is a valid tree of depth 2 and round-trips unchanged

### Requirement: Only the route-owning list SHALL bind its working state to the URL

Only the list that owns its route SHALL read and write its working state in the URL. Secondary tables (an embedded list in `mode="embed"`, an m2m manager, a selection dialog) MUST keep their working state in memory and MUST NOT read or write URL query params.

#### Scenario: Route list writes the URL

- **WHEN** the user sorts the route-owning list `iam.tag.list` by `name`
- **THEN** the URL query changes to include `sort=name`

#### Scenario: Embedded list leaves the URL alone

- **WHEN** the user searches in a list rendered with `mode="embed"` inside a detail view
- **THEN** the URL query is unchanged and the search is held in memory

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

### Requirement: A pure strict parser SHALL validate the working state against an allow-list

A pure function SHALL parse the URL working state against the table's metadata. For `filter` it MUST reject: invalid base64url, an encoded length above the maximum, JSON that fails a guarded parse, a node that is not one of the allowed shapes, any extra key, depth above 2, node count above the maximum, a column that is not a filterable column of the table, an operator not allowed for the filter type of that column, and a value that does not fit the operator and the filter type of that column (shape and format), and, for an `enum` or array-of-enum column, a value that is not one of the options declared by the column. A leaf whose `v` is a string, as T-461 wrote it, MUST stay valid when its operator and value are allowed for the column.

#### Scenario: Table-driven rejection classes

- **WHEN** the parser receives each of: `filter=!!!`, an oversized string, `bm90LWpzb24` (not JSON), `{"and":"x"}`, `{"and":[],"extra":1}`, a three-level tree, a tree over the node limit, `{"c":"secret","o":"eq","v":"x"}` for a non-filterable column, `{"c":"name","o":"gt","v":"x"}` for an operator not allowed on `name`, and `{"c":"createdAt","o":"eq","v":123}` with a wrong value type
- **THEN** each input is rejected and no part of it reaches the table state

#### Scenario: Prototype pollution payload

- **WHEN** the decoded JSON contains `__proto__` or `constructor` keys
- **THEN** the filter is rejected as having extra keys and `Object.prototype` is not modified

#### Scenario: Valid tree accepted

- **WHEN** the filter is `{"and":[{"c":"name","o":"contains","v":"acme"}]}` and `name` is filterable with `contains` allowed
- **THEN** the parser returns the tree unchanged

#### Scenario: Value must fit the operator

- **WHEN** a leaf is `{"c":"amount","o":"between","v":"10"}`, `{"c":"amount","o":"between","v":["1","2","3"]}`, `{"c":"amount","o":"between","v":["",""]}`, `{"c":"status","o":"in","v":"open"}` or `{"c":"name","o":"contains","v":["a"]}`
- **THEN** each filter is rejected

#### Scenario: Enum value must be a declared option

- **WHEN** the leaf is `{"c":"status","o":"in","v":["open","bogus"]}` and `bogus` is not an option of the `status` enum column, or an `overlap` leaf on an array-of-enum column holds an undeclared option
- **THEN** the whole filter is rejected and discarded with a notice

#### Scenario: Operator is checked against the column filter type

- **WHEN** the leaf is `{"c":"createdAt","o":"contains","v":"x"}` on a `date` column, or `{"c":"amount","o":"overlap","v":["1"]}` on a `number` column
- **THEN** each filter is rejected

#### Scenario: Old string-valued URL stays valid

- **WHEN** the URL carries a T-461 filter such as `{"and":[{"c":"name","o":"contains","v":"acme"}]}` on a `text` column
- **THEN** the parser accepts it and the table applies it

### Requirement: An invalid filter SHALL be discarded whole

If any part of `filter` is invalid, the parser SHALL discard the entire filter, never a single leaf, because dropping a branch of an `or` silently changes the result. The UI MUST show a visible notice and the URL MUST be rewritten without the `filter` param. This includes a `greaterThan` or `lessThan` leaf on a text column and a free-text leaf on a relation column.

#### Scenario: One bad leaf discards everything

- **WHEN** `filter` holds an `or` group with a valid leaf and a leaf on a non-filterable column
- **THEN** the table applies no filter, a notice tells the user the filter was invalid and discarded, and the URL no longer contains `filter`

#### Scenario: Other params survive

- **WHEN** `filter` is invalid but `search=acme` and `sort=name` are valid
- **THEN** search and sort are applied and only `filter` is removed from the URL

#### Scenario: Text column with a comparison operator

- **WHEN** `filter` holds `{"and":[{"c":"name","o":"greaterThan","v":"a"}]}` and `name` is a `text` column
- **THEN** the whole filter is discarded with a notice and the URL no longer contains `filter`

#### Scenario: Free-text leaf on a relation column

- **WHEN** `filter` holds `{"and":[{"c":"legalEntity.name","o":"contains","v":"acme"}]}` and that column has the `relation` filter type
- **THEN** the whole filter is discarded with a notice and the URL no longer contains `filter`

### Requirement: An invalid scalar param SHALL be dropped with a notice

An invalid `sort` (unknown or non-sortable column, or malformed direction), `page` (not an integer greater than or equal to 0) or `size` (not one of the page-size options) SHALL be dropped, the default applied, a visible notice shown and the URL rewritten without that param. Valid params are kept.

#### Scenario: Unsortable column

- **WHEN** the URL has `sort=-notAColumn`
- **THEN** the default sort is applied, a notice is shown and `sort` is removed from the URL

#### Scenario: Bad page and size

- **WHEN** the URL has `page=-1&size=7` and 7 is not a page-size option
- **THEN** both are dropped, defaults apply, and the URL is rewritten without them

#### Scenario: Valid sort

- **WHEN** the URL has `sort=-createdAt` and `createdAt` is sortable
- **THEN** the table sorts by `createdAt` descending

### Requirement: Per-type value rules SHALL be injectable into the parser

The parser SHALL receive per-type value rules as an input keyed by column type, so a later change can add type-aware rules without reshaping the parser. The operators and value rules of a column SHALL come from its filter type, and the parser MUST accept `and` and `or` groups. With no rule injected for a type, value checking MUST be limited to the generic shape checks of the operator.

#### Scenario: Injected rule rejects a value

- **WHEN** a rule is injected for type `date` that rejects non-ISO strings and the filter has `{"c":"createdAt","o":"between","v":["yesterday",""]}`
- **THEN** the filter is rejected as invalid

#### Scenario: No rule injected

- **WHEN** no rule is injected for the column type
- **THEN** the parser accepts any value that satisfies the generic checks and the operator allow-list

#### Scenario: Rules come from the static column

- **WHEN** a statically declared column has the `number` filter type and the leaf is `{"c":"amount","o":"between","v":["1","2"]}`
- **THEN** the parser applies the `number` operator set and value rule without any rule injected by the caller

### Requirement: The URL state SHALL be consumed on first load

On first load of a route-owning list, the working state parsed from the URL (or restored from the stored copy) SHALL drive the first fetch. The route resolver MUST NOT always fetch page 0 with the default sort when the URL carries a valid state.

#### Scenario: Deep link to page 2

- **WHEN** the user opens `/iam/tag?page=2&size=20&sort=-name`
- **THEN** the first fetched page is page 2 with 20 rows ordered by `name` descending, and no page-0 fetch precedes it

#### Scenario: No params and no stored copy

- **WHEN** the list is opened with no params and no stored copy
- **THEN** the first fetch uses page 0 and the default sort

#### Scenario: Search in a custom-field module waits for the definitions

- **WHEN** a list whose module declares custom fields is entered with a non-empty `search` (from the URL or from the stored copy)
- **THEN** no first fetch runs before the custom-field definitions load, the table shows its loading state, and once they arrive exactly one fetch runs with every searchable column, static and custom-field; an empty search fetches immediately, and a list without custom fields is unaffected

### Requirement: Column keys not yet known at parse time

The allow-list MUST be evaluated against the column metadata available when the parser runs. How columns whose definitions arrive after mount (custom-field columns) are treated is left to design, and this requirement does not constrain it.

#### Scenario: Statically declared column

- **WHEN** the filter references a column declared statically in the table's column definitions
- **THEN** the allow-list check uses that column's declared filterable flag and allowed operators

### Requirement: A relation leaf SHALL wait for its target lookup before the first fetch

A leaf over a `relation` column is reported by the parser as pending. The route resolver MUST NOT fetch the first page while one is pending. The list component then looks up the ids with its relation sources: all found, it hydrates the filter with names; any missing, it discards the WHOLE filter with a visible notice and rewrites the URL without `filter`. The only fetch runs after that.

#### Scenario: All ids exist

- **WHEN** the URL carries a relation leaf over two ids that both exist
- **THEN** the resolver does not fetch, the list resolves the ids, the chip shows the two names, and one fetch runs already filtered

#### Scenario: One id is missing

- **WHEN** the URL carries a relation leaf over two ids and one no longer exists
- **THEN** the filter is discarded whole with a notice, `filter` leaves the URL, and the only fetch runs without it

#### Scenario: Lookup is not needed without a relation leaf

- **WHEN** the filter holds no relation leaf
- **THEN** the first fetch runs without waiting for any lookup
