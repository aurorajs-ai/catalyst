## ADDED Requirements

### Requirement: Many-to-many search-select partials bind the labels of the initial relation objects

For every aggregate property with `relationship.type: many-to-many` and a `relationship.modulePath`,
whose `widget.type` is `multiple-search-select` or `async-multiple-search-select`, the relationship
partial SHALL emit on the wrapper element a `[selected]` binding. It projects the form's initial
relation objects through `ToOptionsPipe`, with the same display-field template as the `[options]`
binding: `[selected]="initial()?.<relationCamel> | toOptions:'<displayFieldExpr>'"`, where
`<relationCamel>` is the camelCase property name (the same key the model projection reads for
`<singularName>Ids`). The binding SHALL be emitted identically in the `*-form` and the `*-form-embed`
components, in both `front.detailMode` values. A property without a `relationship` (a scalar array
that declares one of these widgets) SHALL NOT receive `[selected]`: it has no relation objects, and
its labels come from its own options. The partial SHALL emit no `[selected]` for any other widget
type. The generator adds no new form input and no new import for this binding: `initial` and
`ToOptionsPipe` are already present whenever the binding is emitted.

#### Scenario: Async m2m partial emits the selected binding

- **WHEN** the codegen emits the form for an aggregate with a `many-to-many` property `permissions` (singular `permission`) with `widget.type: 'async-multiple-search-select'` whose target display field resolves to `{name}`
- **THEN** the `<au-async-multiple-search-select>` element carries `[selected]="initial()?.permissions | toOptions:'{name}'"`
- **AND** it still carries `[options]="permissionOptions() | toOptions:'{name}'"`

#### Scenario: Sync m2m partial emits the selected binding

- **WHEN** the codegen emits the form for an aggregate with a `many-to-many` property `roles` (singular `role`) with `widget.type: 'multiple-search-select'`
- **THEN** the `<au-multiple-search-select>` element carries `[selected]="initial()?.roles | toOptions:'<displayFieldExpr>'"`

#### Scenario: Scalar array with a multi widget gets no selected binding

- **WHEN** the codegen renders `multiple-search-select.eta` or `async-multiple-search-select.eta` for a scalar `array` property `scopeOptions` without `relationship`
- **THEN** the output contains no `[selected]` binding and no `toOptions`

#### Scenario: The rendered form still parses

- **WHEN** the form with the `[selected]` binding is rendered
- **THEN** the emitted component source transpiles with no syntax diagnostics

## MODIFIED Requirements

### Requirement: Four Aurora components, one per (sync/async × single/multi) cell

The Aurora frontend library SHALL expose exactly FOUR components for the searchable select family, each with a focused, type-safe API:

- `<au-search-select>` (sync, single). Backed by `<hlm-combobox>` with default filter. Value type: `string | null`.
- `<au-multiple-search-select>` (sync, multi). Backed by `<hlm-popover>` + `<hlm-command>`: a trigger button with the selected labels, a "Selected options" group, and a client-filtered main list without the selected ids. Value type: `string[]`.
- `<au-async-search-select>` (async, single). Backed by `<hlm-combobox>` with `[filter]="noopFilter"` plus debounced `(searchChange)` and `loading: boolean` input. Value type: `string | null`.
- `<au-async-multiple-search-select>` (async, multi). Backed by `<hlm-popover>` + `<hlm-command>` with no client filtering, plus debounced `(searchChange)`, `(loadMore)` and `loading: boolean` input: the same trigger and "Selected options" group as the sync multi. Value type: `string[]`.

All four components SHALL emit a `touch` output of type `void` whenever their popover closes. This addresses the gotcha where opening and closing the selector without selecting does not mark the form field as touched.

The shared API surface (across the four wrappers, modulo value-type) consists of:

- `value: model<...>(...)` — the FK id(s); a `model()` so the component binds through `[formField]` (Signal Forms).
- `options: input<Option[]>([])` — the option list (preloaded for sync, paginate-loaded for async).
- `placeholder: input<string>('Search...')`.
- `disabled: input<boolean>(false)`.
- `emptyMessage: input<string>('No results')`.
- `valueChange` — emits the FK id(s) (the `model()` change event).
- `touch: output<void>()` — fires on popover close.

The two multi wrappers (`<au-multiple-search-select>` and `<au-async-multiple-search-select>`) SHALL additionally expose:

- `selected: input<Option[]>([])` — labels of ids already in `value` that may be missing from `options` (edit-mode relation objects). The component never drops a selected id because `options` changed, and renders an id with no known label as the raw id.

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

- **WHEN** the host renders `<au-multiple-search-select [value]="ids" [options]="opts" [selected]="labels" />`
- **THEN** the component renders a popover trigger with the selected labels and a command panel whose main list is filtered on the client
- **AND** `(valueChange)` emits `string[]`

#### Scenario: Async multi component

- **WHEN** the host renders `<au-async-multiple-search-select [options]="filtered" [selected]="labels" (searchChange)="onSearch($event)" />`
- **THEN** the component renders a popover trigger with the selected labels and a command panel that does not filter `options` on the client
- **AND** `(searchChange)` is debounced (default 300ms)
- **AND** `(valueChange)` emits `string[]`

#### Scenario: Touched output fires on combobox close

- **WHEN** the user clicks the trigger to open the selector and then clicks outside or presses Escape to close it without selecting an option
- **THEN** the component emits `touch` once (on close)
