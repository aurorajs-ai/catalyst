## MODIFIED Requirements

### Requirement: Four components delivered under `@aurora/components/`

The `@aurora/components/` catalog SHALL expose five standalone Angular components in the folders `async-select-search/`, `grid-select-element/`, `grid-select-multiple-elements/`, `grid-elements-manager/`, and `grid-pick-dialog/`, each with its `index.ts` re-exported from the root barrel `@aurora/components/index.ts`. Each component SHALL have `ChangeDetectionStrategy.OnPush` and use signals (no `BehaviorSubject`, no imperative mutable state).

`grid-pick-dialog` is a reusable presentational component: it wraps `HlmDialog` and a table in manual (server) mode, and it never fetches. The host owns the server-paginated data, typically through `usePaginatedDataTable`, and reacts to the dialog's `stateChange`. It is consumed internally by `grid-select-multiple-elements` (many-to-many manager, multi-pick) and by `grid-select-element` (many-to-one, single-pick).

#### Scenario: Consumer imports any of the five components from the aggregated barrel

- **WHEN** a developer writes `import { GridPickDialog } from '@aurora/components';`
- **THEN** TypeScript resolves the symbol from the barrel and the bundler reports no cycle warning

#### Scenario: Each component is standalone

- **WHEN** the `@Component` decorator of any of the five is inspected
- **THEN** the decorator does not set `standalone: true` explicitly (Angular v20+ default) and declares `imports: [...]` with its dependencies

#### Scenario: The pick dialog never fetches

- **WHEN** the `grid-pick-dialog` source is inspected
- **THEN** it imports no GraphQL composable, fetcher or Apollo symbol; its rows come only from its `data` input

### Requirement: Spartan-ng primitives as UI foundation

Each component SHALL be built on `@spartan-ng/helm/*` primitives (and `@spartan-ng/brain/*` where they apply), without falling back to Angular Material or to native HTML with custom styles. The canonical composition of each component SHALL be:

- `async-select-search` → `hlm-combobox` + `hlm-command` + `hlm-popover` + `hlm-spinner` + `hlm-input`
- `grid-select-element` → `hlm-button` (trigger) + `<au-grid-pick-dialog>` in single-pick mode (`multi=false`)
- `grid-select-multiple-elements` → `useDataTable` in manual mode (outer linked table) + `<au-grid-pick-dialog>` (candidates dialog) + `hlm-button` (toolbar) + `hlm-checkbox` (via `useTableSelection`)
- `grid-elements-manager` → `hlm-button` (add/edit/delete) + `useStaticDataTable` (rows in memory) + `hlm-alert-dialog` (delete confirmation)
- `grid-pick-dialog` → `hlm-dialog` + `useDataTable` in manual mode + `au-data-table` + `au-table-search` + `au-table-pagination` + `hlm-button` (Apply/Cancel toolbar) + `hlm-checkbox`

#### Scenario: grid-* components consume the new presets, not raw createAngularTable

- **WHEN** the code of `grid-select-multiple-elements` or `grid-pick-dialog` is inspected
- **THEN** both bind their table through `useDataTable` with manual sorting and pagination, and neither instantiates `createAngularTable` directly
- **AND** the server-paginated state (`usePaginatedDataTable`) lives in the host, not in the component

#### Scenario: grid-select-element renders no table of its own

- **WHEN** the template of `grid-select-element` is inspected
- **THEN** it contains the trigger button and one `<au-grid-pick-dialog>`, and no `<table>` element

### Requirement: Unit test coverage for `grid-select-element`

`grid-select-element` SHALL have a `grid-select-element.component.spec.ts` that covers: opening the dialog, the request of the first page on open, the propagation of `stateChange` (page, sort and search), the emission of the picked id through `value`, the trigger label from `selected` and from the picked row, the label surviving a page change, the blocked opening when `disabled` is true, and the label association through `hlmFieldLabel`.

`grid-pick-dialog` SHALL have a `grid-pick-dialog.component.spec.ts` that covers: the emission of `linkRequested(ids[])` on Apply with `multi=true`, the ignored click on `disabledIds`, the selection surviving a change of the `data` input (the selection survives a re-fetch), the emission of `closed` on cancel, and `stateChange` carrying `filter: null`.

A host-integration spec SHALL wire `grid-select-element` to `usePaginatedDataTable` with a stubbed paginate function, the same way the generated host does, and SHALL prove that the next page and the search each reach the paginate call.

`grid-select-multiple-elements` (manager) and the other components do NOT require their own unit test beyond what is stated in their requirements — the stories act as a smoke test.

#### Scenario: grid-pick-dialog spec covers selection persistence through data refetch

- **WHEN** the test simulates: initial `data` input → the user selects the row with id="x" → the `data` input changes (refetch with another page, row "x" absent)
- **THEN** it asserts that the internal selection still contains "x"
- **AND** Apply would emit `["x"]` even though "x" is not visible

#### Scenario: Host-integration spec fails when the next page is not requested

- **WHEN** the host-integration test opens the dialog and moves to the next page
- **THEN** it asserts that the stubbed paginate function received `offset` equal to the page size and `limit` equal to the page size
- **AND** the assertion fails if the component or the host stops requesting that page

#### Scenario: Host-integration spec proves the search reaches the query

- **WHEN** the test types a search term while on page 2
- **THEN** the stubbed paginate function receives `offset` 0 and a `where` holding an `or` of `iLike` conditions over the searchable columns, a relation column such as `boundedContext.name` nested as `{ boundedContext: { name: { iLike } } }`

### Requirement: `grid-pick-dialog` is a reusable server-paginated picker

`grid-pick-dialog` SHALL be a standalone presentational component that wraps `HlmDialog` and a table in manual (server) mode; the host owns the server-paginated data (typically through `usePaginatedDataTable`) and reacts to `stateChange`. It SHALL support multi-pick (many-to-many) and single-pick (many-to-one), controlled by the `multi` input. Rows whose id is in `disabledIds` SHALL render a done icon instead of the selection control and SHALL ignore user interaction. The pagination footer SHALL count the selected rows of every page, the same number the Apply button shows. When the host binds no `applyLabel`, `cancelLabel` or `searchPlaceholder`, the dialog SHALL render the translation of the root keys `AddSelected`, `Cancel` and `SearchPlaceholder` in the active language.

**Inputs:**
- `data: DataTableData<T>`, `columns: DataTableColumnDef<T>[]`
- `disabledIds: Set<string>`
- `loading: boolean`, `multi: boolean (default true)`, `open: boolean`
- i18n labels: `title`, `applyLabel`, `cancelLabel`, `searchPlaceholder`, `emptyMessage`, `disabledRowTooltip`; `applyLabel`, `cancelLabel` and `searchPlaceholder` are optional and fall back to the translated root keys

**Outputs:**
- `stateChange: ServerTableState` — sort, page and search; `filter` is always `null` (the dialog offers no column filters)
- `linkRequested: string[]` — `multi=true` emits the array on Apply; `multi=false` emits `[id]` on the click of a non-disabled row
- `closed: void`

#### Scenario: Dialog renders done-icon for disabled rows

- **WHEN** a row has its id in `disabledIds`
- **THEN** the selection cell renders a done icon and no interactive checkbox

#### Scenario: Dialog ignores click on disabled row

- **WHEN** the user clicks a row whose id is in `disabledIds`
- **THEN** the internal selection does not change and no output is emitted

#### Scenario: Dialog emits linkRequested on Apply with multi=true

- **WHEN** `multi=true`, the user selects 3 non-disabled rows and presses Apply
- **THEN** the dialog emits `linkRequested(["id-a", "id-b", "id-c"])` and emits `closed`

#### Scenario: Dialog emits linkRequested immediately with multi=false

- **WHEN** `multi=false` and the user clicks a non-disabled row
- **THEN** the dialog emits `linkRequested(["id-clicked"])` and emits `closed` with no Apply needed

#### Scenario: A search resets the page

- **WHEN** the user is on page 3 and types a search term
- **THEN** the dialog emits `stateChange` with that search, `pagination.pageIndex` 0 and `filter: null`

#### Scenario: Footer counts the selection of every page

- **WHEN** `multi=true`, the user selects 2 rows on page 1, the host replaces `data` with page 2 and the user selects 1 row there
- **THEN** the pagination footer reads 3 selected rows and the Apply button reads `(3)`

#### Scenario: Default labels are translated

- **WHEN** the active language is `es` and the host binds no `applyLabel`, `cancelLabel` or `searchPlaceholder`
- **THEN** the buttons read «Añadir seleccionados» and «Cancelar» and the search placeholder reads «Filtrar...»

#### Scenario: A bound label wins over the translation

- **WHEN** the host binds `cancelLabel` to «Cerrar»
- **THEN** the cancel button reads «Cerrar»

## ADDED Requirements

### Requirement: `grid-select-element` picks one row from a host-paginated dialog

`grid-select-element` SHALL be a trigger button that opens `<au-grid-pick-dialog>` in single-pick mode. The host owns the rows: the component receives `data`, `columns` and `loading`, and emits `stateChange: ServerTableState` for every sort, page or search change. A click on a row SHALL set `value` to the row id and close the dialog. It keeps `value` as a model, so it binds with `[formField]`.

#### Scenario: Opening requests the first page

- **WHEN** the user opens the dialog
- **THEN** the component emits `stateChange` with `pagination.pageIndex` 0, an empty search and `filter: null`

#### Scenario: Nothing is requested while the dialog is closed

- **WHEN** the component renders and the user never opens the dialog
- **THEN** the component emits no `stateChange`

#### Scenario: Picking a row sets the value

- **WHEN** the user clicks the row with id `p2` on the current page
- **THEN** `value` becomes `p2`, the dialog closes and `valueChange` emits `p2`

#### Scenario: Disabled blocks opening

- **WHEN** `disabled` is true
- **THEN** the trigger button is disabled and the dialog cannot open

### Requirement: The trigger label of `grid-select-element` never depends on the current page

The component SHALL label the selected value with `displayWith` applied to the entity whose id equals `value`: the last picked row, else the `selected` input (the linked entity of the record). It SHALL show the placeholder when `value` is null or neither source holds that id. The current page of `data` SHALL NOT be the source of the label.

#### Scenario: Label from the record on open

- **WHEN** `value` is `p1`, `selected` is `{ id: 'p1', code: 'AB', name: 'Foo' }`, `displayWith` renders `'{code} - {name}'` and `data` is empty
- **THEN** the trigger reads `AB - Foo`

#### Scenario: Label survives a page change after a pick

- **WHEN** the user picks `p2` on page 1, and the host later replaces `data` with page 2, which does not hold `p2`
- **THEN** the trigger still reads the label of `p2`

#### Scenario: Unresolvable id shows the placeholder

- **WHEN** `value` is `p9` and neither the picked row nor `selected` has id `p9`
- **THEN** the trigger shows the placeholder

### Requirement: `grid-select-element` clears a nullable value

`grid-select-element` SHALL accept `showClear` (boolean attribute, default `false`). When `showClear` is true and `value` is not null, the trigger SHALL show a clear button that sets `value` to `null` without opening the dialog. The clear button SHALL NOT render when `showClear` is false, when `value` is null or when `disabled` is true.

#### Scenario: Clearing sets the value to null

- **WHEN** `showClear` is true, `value` is `p1` and the user presses the clear button
- **THEN** `value` becomes `null`, `valueChange` emits `null`, the trigger shows the placeholder and the dialog stays closed

#### Scenario: No clear button without showClear

- **WHEN** `showClear` is false and `value` is `p1`
- **THEN** the trigger renders no clear button

#### Scenario: No clear button while disabled or empty

- **WHEN** `showClear` is true and either `disabled` is true or `value` is null
- **THEN** the trigger renders no clear button

## REMOVED Requirements

### Requirement: Zero impact on existing frontend code
**Reason**: It described the first delivery of these components, when no generated output consumed them. The generator now emits `au-grid-select-element`, `au-grid-pick-dialog` and the other relationship components, and this change adds tests beyond `grid-select-element.component.spec.ts` (`grid-select-element.host.spec.ts`, the cross-page footer tests of `table-pagination`).
**Migration**: None. The requirements of this capability and of `frontend-module-generator` describe how the generated output consumes each component.
