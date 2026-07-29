## ADDED Requirements

### Requirement: Relational `webComponent.type` dispatch in `form-body.eta`

The generator SHALL dispatch each aggregate property whose `webComponent.type`
is one of `select`, `multiple-select`, `async-search-select`,
`grid-select-element`, or `grid-select-multiple-elements` to its corresponding
partial under `partials/relationships/`, via the shared form body partial
(`src/templates/codegen/partials/form/form-body.eta`). The dispatch SHALL run BEFORE the basic-type
dispatch (varchar / int / boolean / etc.) so that a relational webComponent
declared on an `id`-typed FK is rendered as a relationship widget rather than
as a numeric input.

The id filter that today drops every `type: 'id'` property MUST be relaxed:
properties with `type: 'id'` AND a non-null `webComponent` SHALL pass through
to the dispatch. Properties with `type: 'id'` and no `webComponent` continue to
be filtered out (legacy behavior — the primary key field on most aggregates).

#### Scenario: FK id with `webComponent.type: select` reaches the relationship dispatch

- **WHEN** an aggregate property has `type: 'id'`, `relationship: { ... }`, and `webComponent: { type: 'select' }`
- **THEN** `form-body.eta` includes `partials/relationships/select.eta` for that property and emits a Spartan dropdown bound to the FK control

#### Scenario: PK id without webComponent is still filtered out

- **WHEN** an aggregate property has `type: 'id'`, `primaryKey: true`, and no `webComponent`
- **THEN** `form-body.eta` skips the property (legacy filter behavior preserved for primary keys)

#### Scenario: Relational dispatch precedes basic-type dispatch

- **WHEN** a property has `type: 'varchar'` AND `webComponent.type: 'select'` (hypothetical mismatch)
- **THEN** the relationship partial wins — `form-body.eta` does NOT fall through to `partials/fields/varchar-field.eta`

### Requirement: Spartan-migrated `select.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/select.eta`
that emits a Spartan-ng `<hlm-select>` (no Material Design markup). The partial
SHALL bind:

- `formControlName` to the kebab-case property name (FK column name).
- `<hlm-select-content>` populated by `@for` over the relation's options input
  signal (`<relSingularName>Options()`).
- Each `<hlm-select-item>` SHALL set `[value]="option.id"` and render
  `option.name` (or whatever `displayField` the relation declares — fallback
  to `name`).

The partial SHALL be wrapped in `<hlm-field>` + `<label hlmFieldLabel>` so that
field-level error rendering is consistent with the basic-type partials.

#### Scenario: select partial emits Spartan markup, not Material

- **WHEN** the generator emits `select.eta` for a module with a `boundedContextId` FK
- **THEN** the rendered output contains `<hlm-select>`, `<hlm-select-trigger>`, `<hlm-select-content>`, and `<hlm-select-item>` tags; it does NOT contain `<mat-form-field>`, `<mat-select>`, or `<mat-option>`

#### Scenario: select partial uses options input signal

- **WHEN** a partial is included for a relation with singular name `boundedContext`
- **THEN** the rendered output contains `@for (option of boundedContextOptions(); ...)` reading the `<bcSingularName>Options` input signal of the form component

### Requirement: Spartan-migrated `multiple-select.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/multiple-select.eta`
that emits a `<hlm-select>` with the `multiple` attribute. The bound FormControl
SHALL accept `string[]` (FK ids array). All other behavior matches `select.eta`
(options come from the relation's input signal, items render `[value]="option.id"`).

#### Scenario: multiple-select partial emits multiple attribute

- **WHEN** the partial is included for a many-to-many relation
- **THEN** the rendered `<hlm-select>` has `multiple` attribute and the underlying FormControl is initialized as `string[]`

### Requirement: `async-search-select.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/async-search-select.eta`
that emits the `<aurora-async-select-search>` component (from
`aurora-catalyst/frontend/src/@aurora/components/async-select-search/`). The
partial SHALL bind the FormControl via the `[value]` / `(valueChange)` pattern
(the component is a dumb pure-input/output — it does NOT support
`formControlName`). On `(valueChange)`, the partial sets the FormControl value
and calls `markAsDirty()` to keep parity with form-state validation. The
partial SHALL also wire `(searchChange)` to a host method (the form template
emits a `<rel>Search` handler that filters the in-memory options).

The partial SHALL be the chosen dispatch for relations with cardinality
many-to-one and large option sets where a paginated/searchable dropdown is
preferred over a simple `<hlm-select>`. The choice between `select.eta` and
`async-search-select.eta` is 100 % manual via the YAML's `webComponent.type`
field — the generator does NOT decide automatically.

#### Scenario: async-search-select partial emits aurora-async-select-search

- **WHEN** the partial is included for a many-to-one relation with `webComponent.type: 'async-search-select'`
- **THEN** the rendered output contains `<aurora-async-select-search>` with `formControlName` and the relation's options/search inputs wired

### Requirement: `grid-select-element.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/grid-select-element.eta`
that emits the `<aurora-grid-select-element>` component (many-to-one with a
table-style selector). Bindings: `[value]/(valueChange)` for the selected FK
id (the component does NOT accept `formControlName`); `[columns]` sourced from
the per-relation columns input signal `<relSingularName>Columns`; `[options]`
sourced from the per-relation options input signal `<relSingularName>Options`.
On `(valueChange)`, the partial updates the FormControl and calls `markAsDirty()`.

#### Scenario: grid-select-element partial emits aurora-grid-select-element

- **WHEN** a partial is included for a many-to-one with `webComponent.type: 'grid-select-element'`
- **THEN** the rendered output contains `<aurora-grid-select-element>` with the proper bindings

### Requirement: `grid-select-multiple-elements.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta`
that emits `<aurora-grid-select-multiple-elements>` for many-to-many relations
where the developer prefers a multi-row table selector over the simpler
`multiple-select`. Same `[value]/(valueChange)` pattern as `grid-select-element`,
except `[value]` is `string[]` and `(valueChange)` emits `string[]`. The
`[columns]` input is sourced from the same per-relation
`<relSingularName>Columns` input signal.

#### Scenario: grid-select-multiple-elements partial emits the right component

- **WHEN** a partial is included for a many-to-many with `webComponent.type: 'grid-select-multiple-elements'`
- **THEN** the rendered output contains `<aurora-grid-select-multiple-elements>` with the proper bindings

### Requirement: Form component receives one `<rel>Options` input per relational property

The generator SHALL declare, for every aggregate property with a relational
`webComponent.type` (one of the 5 listed above), a signal-based input named
`<relSingularName>Options` on the emitted `*-form.component.ts`, typed as
`<TargetAggregate>[]`, where `relSingularName` is the camelCase form of
`relationship.singularName`. The shell that embeds the form MUST pass the
option list (loaded by the route resolver). The form remains dumb regarding
data fetching — it does NOT call `useGraphqlList` or any Apollo client; it
only consumes the input signal.

#### Scenario: form gains one input per relational webComponent

- **WHEN** an aggregate has two relational FKs (e.g. `boundedContextId` with `select` and `roleId` with `select`)
- **THEN** the emitted `*-form.component.ts` declares `readonly boundedContextOptions = input<IamBoundedContext[]>([])` AND `readonly roleOptions = input<IamRole[]>([])`

#### Scenario: form does not own data fetching for relations

- **WHEN** the generator emits a form with relational inputs
- **THEN** the file does NOT import `useGraphqlList`, `useGraphqlPaginate`, or any list fetcher; it only declares the input signals and lets the shell pass values

#### Scenario: pivot form without relational webComponents has no relation inputs

- **WHEN** an aggregate has only basic-type fields and no FK with `webComponent`
- **THEN** the emitted `*-form.component.ts` declares NO `<rel>Options` inputs (zero regression for non-relational modules)

### Requirement: Form template extends conditional imports for relational types

The form component template's conditional imports SHALL recognize each
relational `webComponent.type` and import only the dependencies that are
actually used:

- `select` or `multiple-select` present → import `HlmSelectImports` from
  `@spartan-ng/helm/select` AND `BrnSelectImports` from `@spartan-ng/brain/select`.
- `async-search-select` present → import the
  `AsyncSelectSearchComponent` (or its public name) from `@aurora`.
- `grid-select-element` present → import `GridSelectElementComponent` from `@aurora`.
- `grid-select-multiple-elements` present → import
  `GridSelectMultipleElementsComponent` from `@aurora`.

A module without any relational `webComponent.type` SHALL NOT import any of
these symbols (zero regression for non-relational modules; pivot tables stay
import-clean).

#### Scenario: select-only module imports only select primitives

- **WHEN** a module has one FK with `webComponent.type: 'select'` and no other relational types
- **THEN** the emitted form imports `HlmSelectImports` and `BrnSelectImports` but does NOT import the SPEC-06 components

#### Scenario: pivot module imports no relational dependencies

- **WHEN** a pivot aggregate has only `id` PKs and FKs without `webComponent`
- **THEN** the emitted form imports NO Spartan select primitives and NO SPEC-06 components

### Requirement: Resolver pre-loads options for each relational property

The generated route resolver SHALL pre-load the option list for every aggregate
property with a relational `webComponent.type`. The resolver returns these
under stable keys in `route.snapshot.data` (naming convention:
`<relSingularName>Options`). The shell reads them and forwards them to the form
component's matching input signals.

The resolver SHALL run the option queries in parallel (e.g. via `forkJoin`)
together with the existing aggregate-by-id query, so the route waits for ONE
combined emission instead of N sequential roundtrips.

#### Scenario: resolver loads aggregate + options in parallel

- **WHEN** the route resolver runs for a module with two relational FKs
- **THEN** the resolver issues three GraphQL queries in parallel (the aggregate fetch + two option lists) and returns when all three resolve

#### Scenario: shell forwards options from resolver to form

- **WHEN** the detail shell renders `<au-<mod>-form>`
- **THEN** the shell binds each `<rel>Options` input from `route.snapshot.data['<relSingularName>Options']`

### Requirement: Renamed relationship partials drop `-field` and `-web-component` suffixes

The generator SHALL use unsuffixed names for the relationship partials in
`src/templates/codegen/partials/relationships/`: `select.eta`,
`multiple-select.eta`, `async-search-select.eta`, `grid-select-element.eta`,
`grid-select-multiple-elements.eta`. The legacy Material partials
(`select-web-component.eta`, `multiple-select-web-component.eta`,
`grid-elements-manager-web-component.eta`,
`async-search-multiple-select-web-component.eta`,
`grid-select-element-web-component.eta`,
`grid-select-multiple-elements-web-component.eta`) SHALL be removed during this
change, with the exception that any partial whose target type is deferred to a
future SPEC (e.g. `grid-elements-manager`) MAY remain temporarily to avoid
losing reference markup, but SHALL NOT be referenced from `form-body.eta`.

#### Scenario: form-body.eta references unsuffixed partial names

- **WHEN** dispatch fires for a property with `webComponent.type: 'select'`
- **THEN** the include path is `partials/relationships/select` (not `select-field` and not `select-web-component`)

## MODIFIED Requirements

### Requirement: `*-form.component.ts` contract

The emitted form component SHALL be a DUMB component that owns its
`FormGroup`, validators, and the `<form>` body layout (the field grid). It
SHALL NOT own mutations (no `useGraphqlDetail`, no Apollo) AND SHALL NOT
own any frame — no `<section hlmCard>`, no `<hlm-dialog-content>`, no
page header, no action buttons. Chrome and action buttons are the
responsibility of the shell that embeds the form.

It SHALL expose this surface, using Angular's signal-based `input()` /
`output()` API (NOT the legacy `@Input()` / `@Output()` decorators), to stay
consistent with the rest of the Aurora runtime:

```typescript
import { input, output } from '@angular/core';

readonly initial = input<T | null>(null);               // default null = "new"; object = "edit"
readonly mode = input.required<'new' | 'edit'>();       // required — shell must pass it explicitly (compile error otherwise)
readonly save = output<T>();                            // emits FormGroup value when submit() validates
readonly cancel = output<void>();                       // emitted when the shell requests cancel
submit(): void;                                          // public method; validates and emits `save` if valid, marks touched otherwise

// Per relational property — added by SPEC-09
readonly <relSingularName>Options = input<TargetAggregate[]>([]);
// Additionally, when webComponent.type is grid-select-element or
// grid-select-multiple-elements, the form gains a Columns input:
readonly <relSingularName>Columns = input<DataTableColumnDef<TargetAggregate>[]>([]);
```

For each aggregate property whose `webComponent.type` is one of the 5
relational types (`select`, `multiple-select`, `async-search-select`,
`grid-select-element`, `grid-select-multiple-elements`), the form component
SHALL declare an additional `input<T[]>()` named `<relSingularName>Options`
where `relSingularName` is the camelCase form of `relationship.singularName`.
The form does NOT load these values — the shell, fed by the route resolver,
passes them in.

For relations using `grid-select-element` or `grid-select-multiple-elements`,
the form SHALL ALSO declare `<relSingularName>Columns: input<DataTableColumnDef<T>[]>([])`
because those Spartan components require `[columns]` as `input.required`. The
shell sources the columns from the target aggregate's
`get<TargetPascal>BaseColumns({ translator })` factory (already shipped in
SPEC-06).

`mode` is `input.required()` specifically so that a shell forgetting to
pass it becomes a compile-time error rather than a silent default.

The component SHALL be embeddable without modification in any of these shells:
the routed detail shell (view mode), the list-with-dialog shell (dialog mode),
and the SPEC-06 `grid-elements-manager` (relational child form, deferred to
SPEC-10 in production).

#### Scenario: Form does not import Apollo or detail config

- **WHEN** the generator emits `*-form.component.ts`
- **THEN** the file does NOT import `useGraphqlDetail`, any Apollo symbol, or `*_DETAIL_CONFIG`

#### Scenario: Mode is passed explicitly, not derived

- **WHEN** the parent shell wants to clone an existing row as a new record
- **THEN** it can pass `[initial]="existingRow"` together with `[mode]="'new'"` and the form treats it as a new record, not an edit

#### Scenario: Submit emits form value when valid

- **WHEN** a shell calls the form's public `submit()` method and `signalForm.valid` is true
- **THEN** the component emits `(save)` with the current FormGroup value; it does NOT call any mutation

#### Scenario: Submit is a no-op when invalid

- **WHEN** a shell calls `submit()` and `signalForm.valid` is false
- **THEN** the component does NOT emit `(save)`; it marks invalid controls as touched so field-level validation messages appear

#### Scenario: Cancel emits without side effects

- **WHEN** the user clicks the cancel button
- **THEN** the component emits `(cancel)` with no payload; it does NOT navigate or close any dialog

#### Scenario: Form gains options input per relational webComponent

- **WHEN** an aggregate has a property with `webComponent.type: 'select'` (or any other relational type) and `relationship.singularName: 'boundedContext'`
- **THEN** the emitted form component declares `readonly boundedContextOptions = input<IamBoundedContext[]>([])` alongside the other inputs

#### Scenario: Form without relational webComponents has no relation inputs

- **WHEN** an aggregate has no relational `webComponent.type` (e.g. a pivot or a flat aggregate)
- **THEN** the emitted form component declares ONLY `initial`, `mode`, `save`, `cancel`, `submit` — no `*Options` inputs
