## ADDED Requirements

### Requirement: New widget types for searchable selects (sync and multi variants)

The Aurora YAML schema SHALL accept three new values for `widget.type`:

- `search-select` — sync, single. Combobox with type-to-filter. All options preloaded.
- `multiple-search-select` — sync, multi. Same as `search-select` with multi-selection.
- `async-multiple-search-select` — async, multi. Multi variant of the existing `async-search-select`.

The existing `async-search-select` SHALL continue to function unchanged at the YAML level (no rename of the YAML widget type — only the Aurora component selector changes).

#### Scenario: Sync search-select declared in YAML

- **WHEN** a property declares `widget.type: search-select` and points to a `many-to-one` relationship
- **THEN** the codegen emits a `<au-search-select>` tag in the form-component template
- **AND** the resolver pre-loads all target aggregates via `paginate({ where: {} })`
- **AND** the form-component declares a `<rel>Options: input<TargetAggregate[]>([])` and a computed `<rel>AsOptions` adapter

#### Scenario: Sync multiple-search-select declared in YAML

- **WHEN** a property declares `widget.type: multiple-search-select` on a `many-to-many` relationship
- **THEN** the codegen emits a `<au-multiple-search-select>` tag
- **AND** the FormControl is typed as `string[]` (FK ids)
- **AND** the partial emits `[value]="signalForm.controls.<prop>.value ?? []"` to ensure non-null array binding

#### Scenario: Async multi-select declared in YAML

- **WHEN** a property declares `widget.type: async-multiple-search-select`
- **THEN** the codegen emits a `<au-async-multiple-search-select>` tag with debounced `(searchChange)` wired to a per-relation handler `onSearch<RelPascal>`
- **AND** the FormControl is typed as `string[]`

### Requirement: Aurora component naming convention `au-*`

The four Aurora components for the searchable select family SHALL use the `au-*` selector prefix:

- `<au-search-select>` (new, sync single)
- `<au-multiple-search-select>` (new, sync multi)
- `<au-async-search-select>` (renamed from `aurora-async-select-search`, async single)
- `<au-async-multiple-search-select>` (new, async multi)

The existing component `aurora-async-select-search` (carpeta `async-select-search/`, clase `AsyncSelectSearchComponent`) SHALL be renamed:

- Folder: `async-select-search/` → `async-search-select/`
- Class: `AsyncSelectSearchComponent` → `AsyncSearchSelectComponent`
- Selector: `aurora-async-select-search` → `au-async-search-select`
- Stories file: `async-select-search.stories.ts` → `async-search-select.stories.ts`
- Spec file: `async-select-search.component.spec.ts` → `async-search-select.component.spec.ts`
- Barrel export in `@aurora/components/index.ts` updated.

Aurora components for `grid-select-element` and `grid-select-multiple-elements` are NOT in scope (separate follow-up SPEC).

#### Scenario: Existing async-search-select widget regenerates with new tag

- **WHEN** a module with `widget.type: async-search-select` is regenerated after this SPEC
- **THEN** the form-component import changes from `AsyncSelectSearchComponent` to `AsyncSearchSelectComponent`
- **AND** the emitted tag changes from `<aurora-async-select-search>` to `<au-async-search-select>`
- **AND** the YAML file is NOT modified

### Requirement: Four Aurora components, one per (sync/async × single/multi) cell

The Aurora frontend library SHALL expose exactly FOUR components for the searchable select family, each with a focused, type-safe API:

- `<au-search-select>` (sync, single). Backed by `<hlm-combobox>` with default filter. Value type: `string | null`.
- `<au-multiple-search-select>` (sync, multi). Backed by `<hlm-combobox-multiple>` with default filter. Value type: `string[]`.
- `<au-async-search-select>` (async, single). Backed by `<hlm-combobox>` with `[filter]="noopFilter"` plus debounced `(searchChange)` and `loading: boolean` input. Value type: `string | null`.
- `<au-async-multiple-search-select>` (async, multi). Backed by `<hlm-combobox-multiple>` with `[filter]="noopFilter"` plus debounced `(searchChange)` and `loading: boolean` input. Value type: `string[]`.

All four components SHALL emit a `touched` output of type `void` whenever the underlying combobox's popover host directive dispatches `(closed)`. This addresses the gotcha where opening and closing the combobox without selecting does not mark the FormControl as touched.

The shared API surface (across the four wrappers, modulo value-type) consists of:

- `value: input<...>(...)` — the FK id(s).
- `options: input<Option[]>([])` — the option list (preloaded for sync, paginate-loaded for async).
- `placeholder: input<string>('Search...')`.
- `disabled: input<boolean>(false)`.
- `emptyMessage: input<string>('No results')`.
- `errorMessage: input<string | null>(null)`.
- `valueChange: output<...>()` — emits the FK id(s).
- `touched: output<void>()` — fires on combobox close.

The async wrappers (`<au-async-search-select>` and `<au-async-multiple-search-select>`) SHALL additionally expose:

- `loading: input<boolean>(false)`.
- `debounce: input<number>(300)`.
- `searchChange: output<string>()` — debounced query string.

#### Scenario: Sync single component

- **WHEN** the host renders `<au-search-select [value]="x" [options]="opts" />`
- **THEN** the rendered combobox uses Spartan's default filter (client-side)
- **AND** `(valueChange)` emits `string | null`
- **AND** there is NO debounce, NO `(searchChange)` output, NO loading state

#### Scenario: Sync multi component

- **WHEN** the host renders `<au-multiple-search-select [value]="ids" [options]="opts" />`
- **THEN** the rendered combobox is `<hlm-combobox-multiple>` with default filter
- **AND** `(valueChange)` emits `string[]`

#### Scenario: Async multi component

- **WHEN** the host renders `<au-async-multiple-search-select [options]="filtered" (searchChange)="onSearch($event)" />`
- **THEN** the rendered combobox is `<hlm-combobox-multiple>` with `[filter]="noopFilter"`
- **AND** `(searchChange)` is debounced (default 300ms)
- **AND** `(valueChange)` emits `string[]`

#### Scenario: Touched output fires on combobox close

- **WHEN** the user clicks the trigger to open the combobox and then clicks outside or presses Escape to close it without selecting an option
- **THEN** the component emits `touched` once (on close)
- **AND** the host wires `(touched)="signalForm.controls.<prop>.markAsTouched()"`

### Requirement: Async search refetch flow — form emits output, shell handles refetch

For async search-select variants (`async-search-select`, `async-multiple-search-select`), the form-component SHALL NOT generate an `onSearch<RelPascal>` private method. Instead, it SHALL emit an `output<string>()` named `<relSingular>Search`. The corresponding partial SHALL wire the wrapper's `(searchChange)` to `<relSingular>Search.emit($event)`.

The shell-component (detail or list, whichever hosts the form) SHALL generate a handler `async on<RelPascal>Search(query: string)` for each async relation, which:

1. Builds a `where` clause using `buildSearchWhere(query, this.<relSingular>SearchColumns)`.
2. Calls `queryPaginate<TargetAggregate>(LIST_CONFIG.queryPagination, LIST_CONFIG.paginationKey, LIST_CONFIG.fields, { query: { where, offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } })`.
3. Updates the `<relSingular>Options` signal with the resulting rows.

The shell SHALL pre-compute `<relSingular>SearchColumns = getSearchableColumnIds(get<TargetPascal>StandaloneColumns({ translator: this.transloco }))` once at construction.

The frame partials (`view-frame.eta`, `view-frame-tabbed.eta`, `dialog-frame.eta`) SHALL forward `(<relSingular>Search)="on<RelPascal>Search($event)"` for each async relation.

Sync search-select variants do NOT need this flow — Spartan's built-in client-side filter handles the type-to-filter UX over the preloaded `<relSingular>Options`.

#### Scenario: Async search triggers a server-side refetch

- **WHEN** the user types into a `<au-async-search-select>` field
- **AND** the wrapper debounces and emits `(searchChange)` after 300ms
- **THEN** the form re-emits via its `<relSingular>Search` output to the shell
- **AND** the shell's `on<RelPascal>Search(query)` handler runs `queryPaginate` with the search where-clause
- **AND** the shell's `<relSingular>Options` signal is updated with the new rows
- **AND** the form's `<au-async-search-select>` re-renders with the filtered options

#### Scenario: Sync search-select does not need a refetch flow

- **WHEN** the user types into a `<au-search-select>` field
- **THEN** Spartan's default combobox filter runs client-side over the preloaded `<relSingular>Options`
- **AND** no output is emitted from the form
- **AND** no handler is generated in the shell

### Requirement: Form template extends RELATIONAL_TYPES and AsOptions adapter generation

The form-component template (`__module_name__-form.component.ts.eta`) SHALL include the three new widget types in its `RELATIONAL_TYPES` set, ensuring the dispatch in `form-body.eta` recognizes them as relational properties (not basic types).

The form-component template SHALL emit a `computed<rel>AsOptions` adapter (`TargetAggregate[]` → `Option[]`) for each property whose `widget.type` is one of the four search-select variants:

- `search-select`
- `multiple-search-select`
- `async-search-select`
- `async-multiple-search-select`

The form-component template SHALL emit a default `onSearch<RelPascal>(query: string): void` handler ONLY for properties whose `widget.type` is `async-search-select` or `async-multiple-search-select`.

The form-component template SHALL emit `<rel>ItemToString` ONLY for `select` and `multiple-select` (the combobox component handles its own item-to-string internally).

#### Scenario: Sync search-select needs AsOptions but no onSearch

- **WHEN** the codegen processes a property with `widget.type: search-select`
- **THEN** the emitted form-component declares `readonly <rel>Options = input<TargetAggregate[]>([])` AND `protected readonly <rel>AsOptions = computed<Option[]>(() => this.<rel>Options().map(...))`
- **AND** the form-component does NOT declare `onSearch<RelPascal>`
- **AND** the form-component does NOT declare `<rel>ItemToString`

#### Scenario: Async multi-select needs AsOptions and onSearch

- **WHEN** the codegen processes a property with `widget.type: async-multiple-search-select`
- **THEN** the emitted form-component declares `<rel>AsOptions` AND `onSearch<RelPascal>(query: string)` with default in-memory pass-through

### Requirement: Resolver template pre-loads options for all search-select variants

The detail and list resolver templates SHALL include pre-loading for properties of the four search-select widget types. The pre-load fetcher SHALL use `paginate({ where: {} })` for the sync variants (full target dataset) and `paginate({ where: {}, limit: PAGE_SIZE })` for the async variants (initial page).

The resolver SHALL return the resolved data shape `{ item, <rel>Options }` (detail) or `{ pagination, <rel>Options }` (list), matching the existing SPEC-09 contract for relational widgets.

#### Scenario: Sync search-select pre-loads full dataset

- **WHEN** the detail resolver is generated for a module with a `widget.type: search-select` property
- **THEN** the resolver invokes `paginate({ where: {} })` for the target aggregate via `forkJoin`
- **AND** the resolved object includes `<rel>Options: TargetAggregate[]`

#### Scenario: Async search-select pre-loads first page

- **WHEN** the detail resolver is generated for a module with a `widget.type: async-search-select` property
- **THEN** the resolver invokes `paginate({ where: {}, limit: DEFAULT_PAGE_SIZE })` for the target aggregate
- **AND** the resolved object includes `<rel>Options: TargetAggregate[]`

### Requirement: Empty-state i18n key

The four search-select Aurora components SHALL accept an `emptyMessage: string` input that the host SHALL bind to a transloco-resolved key. The relationship partials in the CLI SHALL emit `[emptyMessage]="t('Aurora.NoResults')"` so the empty state is consistent across all generated forms.

The `Aurora.NoResults` key SHALL be defined in the Aurora frontend transloco scope so that consumers of the Aurora library do NOT need to add it to each bounded-context dictionary.

#### Scenario: Empty state shows translated message

- **WHEN** the user types a query that filters out all options in a sync search-select
- **THEN** the `<hlm-combobox-empty>` renders the translated string from `Aurora.NoResults`

### Requirement: JSON schema enum extension

The file `aurora-json-schema/aurora-1.4.json` SHALL include the three new widget types in the `widget.type` enum:

- `search-select`
- `multiple-search-select`
- `async-multiple-search-select`

The existing `async-search-select` enum value SHALL remain unchanged.

#### Scenario: New widget type validates against schema

- **WHEN** a YAML file with `widget.type: search-select` is validated against `aurora-1.4.json`
- **THEN** validation passes
