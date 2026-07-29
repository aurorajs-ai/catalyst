# frontend-module-generator Delta Specification

## MODIFIED Requirements

### Requirement: Form effect projects m2m read shape to FormControl write shape on edit

The form component's model SHALL be a `linkedSignal<{...}>(() => { ... })` whose computation derives the model value from `initial()`, replacing the prior `signal<{...}>({ ...defaults })` declaration plus the `constructor() { effect(() => { ... this.model.set(...); }) }` hydration block. The `linkedSignal` is a `WritableSignal`, so `form(this.model, ...)` consumes it unchanged with no cast.

The computation SHALL read `const init = this.initial();` and return a single object literal containing one entry per emitted control. Because `linkedSignal` has no early return, the computation runs even when `initial()` is `null`; every entry therefore coalesces the SOURCE itself (`init?.<field>`), falling back to the control default when `init` is `null`:

- For every scalar control, the entry SHALL be `<name>: init?.<name> ?? <default>` where `<default>` is the literal from `getPickModelDefault`.
- For every scalar-`array` control carrying a relational widget but no relationship, the entry SHALL null-filter element-wise: `<name>: (init?.<name> ?? []).flatMap((v) => (v != null ? [v] : []))`.
- For every many-to-many property with a widget (primary form template only), the entry SHALL project the denormalized read `init.<plural>: TargetAggregate[]` to the normalized write `<singularName>Ids: string[]` by mapping each element to its `id`: `<singularName>Ids: (init?.<plural> ?? []).flatMap((item) => (item?.id ? [item.id] : []))`.

The form component SHALL NOT declare a `constructor()` solely for model hydration, SHALL NOT import `effect` from `@angular/core`, and SHALL import `linkedSignal` from `@angular/core`. The `signal` import SHALL be present ONLY when the form uses tabs (for `activeTab = signal<string>(...)`); a form without tabs SHALL NOT import `signal`.

The model TYPE block (`linkedSignal<{ <name>: <valueType>; ... }>`) SHALL stay in lockstep with the `form()` schema and the emitted validators — one type line per emitted control, using the `getControlValueType` mapping. Properties NOT covered by an m2m widget pass through unchanged (`init?.<name> ?? <default>`); the embed form template carries no m2m branch (`allowManyToManyRelationShip: false`).

#### Scenario: Edit mode hydrates m2m control from the denormalized aggregate

- **WHEN** the shell passes `initial: { ..., applications: [{ id: 'uuid-1', name: 'Foo' }, { id: 'uuid-2', name: 'Bar' }] }` and `mode: 'edit'`
- **THEN** the `linkedSignal` computation returns `{ ..., applicationIds: ['uuid-1', 'uuid-2'] }`
- **AND** the rendered m2m widget (`multiple-select` / `multiple-search-select` / `async-multiple-search-select`) reflects the two selected items

#### Scenario: New mode (null source) falls back to defaults

- **WHEN** `initial()` is `null` (new mode)
- **THEN** the `linkedSignal` computation returns every entry at its control default — `''` for string-backed fields, `null` for numeric/date/enum/id fields, `false` for boolean, `[]` for array and m2m `Ids` controls
- **AND** no `constructor()` runs and no `model.set(...)` is emitted

#### Scenario: Edit mode with null m2m falls back to empty array

- **WHEN** the shell passes `initial: { ..., applications: null }` and `mode: 'edit'`
- **THEN** the `linkedSignal` computation returns `{ ..., applicationIds: [] }`

#### Scenario: Aggregate without m2m widget projects scalars only

- **WHEN** an aggregate has no m2m property with a widget
- **THEN** the `linkedSignal` computation returns one `init?.<name> ?? <default>` entry per scalar control (and the scalar-array `flatMap` entry where applicable), with no m2m projection branch

#### Scenario: Imports drop `effect`, conditionalize `signal`, add `linkedSignal`

- **WHEN** a form component is emitted with NO tabs
- **THEN** the `@angular/core` import contains `linkedSignal` and does NOT contain `effect` or `signal`

#### Scenario: Tabs mode retains `signal` for `activeTab`

- **WHEN** a form component is emitted WITH tabs (`useFormTabs` true)
- **THEN** the `@angular/core` import contains `linkedSignal`, `computed`, and `signal` (the latter for `activeTab = signal<string>(...)`) and does NOT contain `effect`

### Requirement: Form component receives one `<rel>Options` input per relational property

The generator SHALL declare a signal-based options input on the emitted `*-form.component.ts` for every aggregate property whose `widget.type` is relational, covering BOTH the relational-property case AND the scalar-array case. For a property backed by a `relationship`, the input is named `<relSingularName>Options` (camelCase of `relationship.singularName`, or `relationship.field` for many-to-one) and typed `<TargetAggregate>[]`. For a scalar `array` property that carries a relational `widget.type` but has NO `relationship` (e.g. `scopeOptions` with `widget.type: 'multiple-search-select'`), the input is named `<propCamel>` (the camelCase property name, matching the `[options]="<propCamel>()"` binding the relationship partial already emits) and typed `Option[]`. The form remains dumb regarding data fetching — it only consumes the input signal.

For the scalar-array-with-relational-widget case, the form's `init` projection in the model `linkedSignal` computation SHALL null-filter the array element-wise AND coalesce the null source — `(init?.<propCamel> ?? []).flatMap((v) => (v != null ? [v] : []))` — so the `Maybe<string>[]` read shape is coerced to the control's `string[]` type without violating Angular strict-mode null checks, mirroring the many-to-many `flatMap` null-guard. The `init?.` source coalesce (rather than `init.`) is required because the `linkedSignal` computation runs even when `initial()` is `null`.

#### Scenario: form gains one input per relational property

- **WHEN** an aggregate has two relational FKs (e.g. `boundedContextId` with `select` and `roleId` with `select`)
- **THEN** the emitted `*-form.component.ts` declares `readonly boundedContextOptions = input<IamBoundedContext[]>([])` AND `readonly roleOptions = input<IamRole[]>([])`

#### Scenario: scalar-array field with a relational widget gains an Option options input

- **WHEN** an aggregate has a scalar `array` property `scopeOptions` carrying `widget.type: 'multiple-search-select'` and NO `relationship`
- **THEN** the emitted `*-form.component.ts` declares `readonly scopeOptions = input<Option[]>([])`, imports `Option` from `@aurora`, and the relationship partial's `[options]="scopeOptions()"` binding resolves

#### Scenario: scalar-array init projection is null-filtered and null-safe on source

- **WHEN** the form projects an edit-mode `initial` value into the model for a scalar-array-with-relational-widget field
- **THEN** the emitted projection inside the `linkedSignal` computation is `(init?.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : []))`, producing a clean `string[]` from the `Maybe<string>[]` read shape and not throwing when `initial()` is `null`

#### Scenario: form without relational widgets has no options inputs

- **WHEN** an aggregate has no relational `widget.type` (e.g. a pivot or a flat aggregate)
- **THEN** the emitted form declares ONLY `initial`, `mode`, `save`, `cancel`, `submit` — no `*Options` inputs
