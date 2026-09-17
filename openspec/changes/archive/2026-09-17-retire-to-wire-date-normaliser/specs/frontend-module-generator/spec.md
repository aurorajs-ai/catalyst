## ADDED Requirements

### Requirement: The `@aurora` frontend lib exposes exactly one date wire normaliser

The frontend runtime library SHALL provide `toWireDateTime(value: string | null | undefined): string | null`
and SHALL NOT provide any normaliser for a `date` value.

`GraphQLISODateTime` is declared in the SDL with no `@Scalar()` implementation, so graphql-js
serialises it with `identityFunc` and the Postgres driver's raw text reaches the browser unchanged
— a `dateTime` property reads back as `2026-08-30 22:00:00+00`. `toWireDateTime` converts that text
into a UTC ISO timestamp for the form model, preserving the instant rather than truncating it,
returning `null` for an absent value and passing an unparseable value through untouched.

A normaliser for `date` SHALL NOT exist, because the value the API returns for a `date` property is
already a bare `YYYY-MM-DD`: such a function is the identity on every input the contract can
produce. The helper is HAND-AUTHORED — not emitted by codegen — following
the same convention as `arrayMinLengthValidator` and the other primitives under `@aurora/lib/`, and
it SHALL be reachable through the `@aurora` root barrel so generated code can resolve
`import { toWireDateTime } from '@aurora'`.

#### Scenario: The dateTime normaliser converts driver text to canonical UTC ISO

- **WHEN** `toWireDateTime` receives the text the API returns for a stored `dateTime`, such as `2026-08-30 22:00:00+00`
- **THEN** it returns `2026-08-30T22:00:00.000Z`

#### Scenario: The dateTime normaliser preserves the instant across an offset

- **WHEN** `toWireDateTime` receives an offset-bearing value such as `2026-08-01T16:23:45+02:00`
- **THEN** it returns `2026-08-01T14:23:45.000Z`, the same instant expressed in UTC

#### Scenario: No date normaliser is exported

- **WHEN** application code resolves the `@aurora` public surface
- **THEN** no symbol normalising a `date` value to the wire shape is exported
- **AND** an import of such a symbol fails to compile

## MODIFIED Requirements

### Requirement: Form effect projects m2m read shape to FormControl write shape on edit

The form component's model SHALL be a `linkedSignal<{...}>(() => { ... })` whose computation derives the model value from `initial()`, replacing the prior `signal<{...}>({ ...defaults })` declaration plus the `constructor() { effect(() => { ... this.model.set(...); }) }` hydration block. The `linkedSignal` is a `WritableSignal`, so `form(this.model, ...)` consumes it unchanged with no cast.

The computation SHALL read `const init = this.initial();` and return a single object literal containing one entry per emitted control. Because `linkedSignal` has no early return, the computation runs even when `initial()` is `null`; every entry therefore coalesces the SOURCE itself (`init?.<field>`), falling back to the control default when `init` is `null`:

- For every scalar control, the entry SHALL be `<name>: init?.<name> ?? <default>` where `<default>` is the literal from `getPickModelDefault`. A property of type `dateTime` is the one exception: its entry SHALL be `<name>: toWireDateTime(init?.<name>)`, because the value the API returns for a `dateTime` is the driver's raw text and reaches the form model only after normalisation to UTC ISO. A property of type `date` takes the generic form with no wrapper, its read value already being a bare `YYYY-MM-DD`; a property of type `timestamp` likewise, its runtime value being an epoch number rather than a date string.
- For every scalar-`array` control carrying a relational widget but no relationship, the entry SHALL null-filter element-wise: `<name>: (init?.<name> ?? []).flatMap((v) => (v != null ? [v] : []))`.
- For every many-to-many property with a widget (primary form template only), the entry SHALL project the denormalized read `init.<plural>: TargetAggregate[]` to the normalized write `<singularName>Ids: string[]` by mapping each element to its `id`: `<singularName>Ids: (init?.<plural> ?? []).flatMap((item) => (item?.id ? [item.id] : []))`.

The form component SHALL NOT declare a `constructor()` solely for model hydration, SHALL NOT import `effect` from `@angular/core`, and SHALL import `linkedSignal` from `@angular/core`. The `signal` import SHALL be present ONLY when the form uses tabs (for `activeTab = signal<string>(...)`); a form without tabs SHALL NOT import `signal`.

The `toWireDateTime` import SHALL be gated by presence: the emitted `*-form.component.ts` and `*-form-embed.component.ts` SHALL import `toWireDateTime` from `@aurora` when and only when a rendered field is of type `dateTime`. No other wire normaliser SHALL be imported for a date-like field.

Seeding a `date` directly preserves the value's provenance unchanged — it still comes from the edited record and from nothing else — so this requirement is compatible with BR-BILLER-001.

The model TYPE block (`linkedSignal<{ <name>: <valueType>; ... }>`) SHALL stay in lockstep with the `form()` schema and the emitted validators — one type line per emitted control, using the `getControlValueType` mapping. Properties NOT covered by an m2m widget pass through unchanged (`init?.<name> ?? <default>`, or the `toWireDateTime` form for a `dateTime`); the embed form template carries no m2m branch (`allowManyToManyRelationShip: false`).

#### Scenario: Edit mode hydrates m2m control from the denormalized aggregate

- **WHEN** the shell passes `initial: { ..., applications: [{ id: 'uuid-1', name: 'Foo' }, { id: 'uuid-2', name: 'Bar' }] }` and `mode: 'edit'`
- **THEN** the `linkedSignal` computation returns `{ ..., applicationIds: ['uuid-1', 'uuid-2'] }`
- **AND** the rendered m2m widget (`multiple-select` / `multiple-search-select` / `async-multiple-search-select`) reflects the two selected items

#### Scenario: New mode (null source) falls back to defaults

- **WHEN** `initial()` is `null` (new mode)
- **THEN** the `linkedSignal` computation returns every entry at its control default — `''` for string-backed fields, `null` for numeric/date/enum/id fields, `false` for boolean, `[]` for array and m2m `Ids` controls
- **AND** a `dateTime` entry also yields `null`, because `toWireDateTime` returns `null` for an absent value
- **AND** no `constructor()` runs and no `model.set(...)` is emitted

#### Scenario: Edit mode with null m2m falls back to empty array

- **WHEN** the shell passes `initial: { ..., applications: null }` and `mode: 'edit'`
- **THEN** the `linkedSignal` computation returns `{ ..., applicationIds: [] }`

#### Scenario: Aggregate without m2m widget projects scalars only

- **WHEN** an aggregate has no m2m property with a widget
- **THEN** the `linkedSignal` computation returns one `init?.<name> ?? <default>` entry per scalar control (the `toWireDateTime` entry for a `dateTime` property, and the scalar-array `flatMap` entry, where applicable), with no m2m projection branch

#### Scenario: Imports drop `effect`, conditionalize `signal`, add `linkedSignal`

- **WHEN** a form component is emitted with NO tabs
- **THEN** the `@angular/core` import contains `linkedSignal` and does NOT contain `effect` or `signal`

#### Scenario: Tabs mode retains `signal` for `activeTab`

- **WHEN** a form component is emitted WITH tabs (`useFormTabs` true)
- **THEN** the `@angular/core` import contains `linkedSignal`, `computed`, and `signal` (the latter for `activeTab = signal<string>(...)`) and does NOT contain `effect`

#### Scenario: A date field is seeded directly

- **WHEN** a form component is generated for a module with a property of type `date` named `startDate`
- **THEN** the emitted model seeds it as `startDate: init?.startDate ?? null`
- **AND** the emitted component imports no normaliser on account of that property

#### Scenario: A dateTime field is seeded through the normaliser

- **WHEN** a form component is generated for a module with a property of type `dateTime` named `issuedAt`
- **THEN** the emitted model seeds it as `issuedAt: toWireDateTime(init?.issuedAt)`
- **AND** the emitted component imports `toWireDateTime` from `@aurora`

#### Scenario: A timestamp field stays raw

- **WHEN** a form component is generated for a module with a property of type `timestamp`
- **THEN** the emitted model seeds it from the read value with no normaliser applied

#### Scenario: A module with only date fields imports no normaliser

- **WHEN** a form component is generated for a module whose only date-like property is of type `date`
- **THEN** the emitted component imports neither wire normaliser
- **AND** it still imports the date picker, because picker imports are gated separately from normaliser imports
