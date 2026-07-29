## ADDED Requirements

### Requirement: `ToOptionsPipe` in `@aurora` frontend lib

The Aurora frontend lib SHALL expose a pure standalone pipe `ToOptionsPipe` (selector `toOptions`) that adapts an array of items into the `Option[]` shape consumed by the search-select-family components.

The pipe SHALL:

- Accept `items: ReadonlyArray<T | null | undefined> | null | undefined`.
- Accept a second argument `template: string` defaulting to `'{name}'`.
- Skip items where `id` is missing, `null`, or `undefined` (no `Option` emitted for them).
- Interpolate every `{<identifier>}` placeholder in `template` with the corresponding property of the item, coercing `null`/`undefined` to empty string.
- Emit non-matching characters in `template` verbatim, preserving separators (`'{code} - {name}'` → `'AB - Foo'`).
- Be declared `pure: true` so OnPush + zoneless consumers memoize by reference.

The pipe SHALL be re-exported from the `@aurora` public barrel so consumers import it as `import { ToOptionsPipe } from '@aurora'`.

#### Scenario: Identifier-shape template emits single-field label

- **WHEN** the pipe is invoked as `items | toOptions:'name'` with `items = [{ id: 'a', name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: 'Foo' }]`

#### Scenario: Curly-wrapped identifier template emits single-field label

- **WHEN** the pipe is invoked as `items | toOptions:'{name}'` with `items = [{ id: 'a', name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: 'Foo' }]`

#### Scenario: Multi-placeholder template interpolates and preserves separators

- **WHEN** the pipe is invoked as `items | toOptions:'{code} - {name}'` with `items = [{ id: 'a', code: 'AB', name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: 'AB - Foo' }]`

#### Scenario: Default template falls back to `{name}`

- **WHEN** the pipe is invoked as `items | toOptions` with `items = [{ id: 'a', name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: 'Foo' }]`

#### Scenario: Items without id are skipped

- **WHEN** the pipe is invoked with `items = [{ id: null, name: 'X' }, { id: 'a', name: 'Y' }]`
- **THEN** the result is `[{ value: 'a', label: 'Y' }]`

#### Scenario: Null and undefined inputs return empty array

- **WHEN** the pipe is invoked with `items = null` (or `undefined`)
- **THEN** the result is `[]`

#### Scenario: Null property value coerces to empty string

- **WHEN** the pipe is invoked as `items | toOptions:'{code} - {name}'` with `items = [{ id: 'a', code: null, name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: ' - Foo' }]`

### Requirement: Generator helper `getTargetDisplayFieldTemplate`

The generator SHALL expose `getTargetDisplayFieldTemplate(modulePath: string): string` (sister to the existing `getTargetDisplayField`), returning the full `displayField` value of the target aggregate suitable for use as the second argument of `ToOptionsPipe`:

- Identifier shape (e.g. `'email'`) → returned wrapped as `'{email}'`.
- Template shape (e.g. `'{code} - {name}'`) → returned verbatim.
- Unset → returned as `'{name}'`.

The existing `getTargetDisplayField` (which returns only the first identifier) SHALL remain unchanged and continue to power FK accessor-key emission and delete-toast property access.

#### Scenario: Helper returns wrapped identifier for identifier shape

- **WHEN** the target aggregate declares `front.displayField: 'email'`
- **THEN** `getTargetDisplayFieldTemplate(modulePath)` returns `'{email}'`

#### Scenario: Helper returns template verbatim for template shape

- **WHEN** the target aggregate declares `front.displayField: '{code} - {name}'`
- **THEN** `getTargetDisplayFieldTemplate(modulePath)` returns `'{code} - {name}'`

#### Scenario: Helper defaults to `{name}` when unset

- **WHEN** the target aggregate does NOT declare `front.displayField`
- **THEN** `getTargetDisplayFieldTemplate(modulePath)` returns `'{name}'`

## MODIFIED Requirements

### Requirement: Form template extends RELATIONAL_TYPES and AsOptions adapter generation

The form-component template (`__module_name__-form.component.ts.eta`) SHALL include the three new widget types in its `RELATIONAL_TYPES` set, ensuring the dispatch in `form-body.eta` recognizes them as relational properties (not basic types).

The form-component template SHALL NOT emit a `<rel>AsOptions` computed adapter. The `TargetAggregate[]` → `Option[]` conversion lives at the binding site inside the relationship partial, via `ToOptionsPipe`. For each property whose `widget.type` is one of the four search-select variants, the form-component declares only the `<rel>Options: input<TargetAggregate[]>([])` signal input; the binding emitted by the partial is `[options]="<rel>Options() | toOptions:'<displayFieldExpr>'"` where `displayFieldExpr` is resolved per relation via `getTargetDisplayFieldTemplate(modulePath)`.

The form-component template SHALL emit a default `onSearch<RelPascal>(query: string): void` handler ONLY for properties whose `widget.type` is `async-search-select` or `async-multiple-search-select`.

The form-component template SHALL emit `<rel>ItemToString` ONLY for `select` and `multiple-select` (the combobox component handles its own item-to-string internally).

The form-component template SHALL include `ToOptionsPipe` in its `@aurora` import set AND in the `@Component.imports[]` array when at least one search-select-family widget is present (`hasAnySearchSelectField`).

The form-component template SHALL NOT import `type Option` from `@aurora` when the search-select-family is the only branch that would have required it (which is the case in the present codegen — no other emission consumes `Option` inside the form component).

The form-component template SHALL NOT import `computed` from `@angular/core` when no remaining branch needs it. The tab-error branch (`useFormTabs`) is the only remaining consumer; absent that branch, `computed` is dropped from the core import set.

#### Scenario: Sync search-select declares input but no AsOptions computed

- **WHEN** the codegen processes a property with `widget.type: search-select`
- **THEN** the emitted form-component declares `readonly <rel>Options = input<TargetAggregate[]>([])`
- **AND** the form-component does NOT declare `protected readonly <rel>AsOptions`
- **AND** the relationship partial emits `[options]="<rel>Options() | toOptions:'<displayFieldExpr>'"` where `<displayFieldExpr>` is the result of `getTargetDisplayFieldTemplate` for the target aggregate
- **AND** the form-component does NOT declare `onSearch<RelPascal>`
- **AND** the form-component does NOT declare `<rel>ItemToString`

#### Scenario: Async multi-select declares onSearch but no AsOptions computed

- **WHEN** the codegen processes a property with `widget.type: async-multiple-search-select`
- **THEN** the emitted form-component declares `onSearch<RelPascal>(query: string)` with default in-memory pass-through
- **AND** the form-component does NOT declare `<rel>AsOptions`
- **AND** the relationship partial emits the `ToOptionsPipe` binding identically to the sync case

#### Scenario: Search-select-family form imports the pipe

- **WHEN** an aggregate has at least one property with `widget.type` in `{ search-select, multiple-search-select, async-search-select, async-multiple-search-select }`
- **THEN** the emitted form-component imports `ToOptionsPipe` from `@aurora`
- **AND** the `@Component.imports[]` array includes `ToOptionsPipe`
- **AND** the form-component does NOT import `type Option` from `@aurora`
- **AND** the form-component does NOT import `computed` from `@angular/core` unless `useFormTabs` is true

#### Scenario: Aggregate with displayField template shape interpolates correctly

- **WHEN** the target aggregate of a search-select-family widget declares `front.displayField: '{code} - {name}'`
- **THEN** the relationship partial emits `[options]="<rel>Options() | toOptions:'{code} - {name}'"`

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
- **AND** the form-component declares a `<rel>Options: input<TargetAggregate[]>([])` (NO accompanying `<rel>AsOptions` computed — the adaptation lives in the `[options]` binding via `ToOptionsPipe`)

#### Scenario: Sync multiple-search-select declared in YAML

- **WHEN** a property declares `widget.type: multiple-search-select` on a `many-to-many` relationship
- **THEN** the codegen emits a `<au-multiple-search-select>` tag
- **AND** the FormControl is typed as `string[]` (FK ids)
- **AND** the partial emits `[value]="signalForm.controls.<prop>.value ?? []"` to ensure non-null array binding

#### Scenario: Async multi-select declared in YAML

- **WHEN** a property declares `widget.type: async-multiple-search-select`
- **THEN** the codegen emits a `<au-async-multiple-search-select>` tag with debounced `(searchChange)` wired to a per-relation handler `onSearch<RelPascal>`
- **AND** the FormControl is typed as `string[]`
