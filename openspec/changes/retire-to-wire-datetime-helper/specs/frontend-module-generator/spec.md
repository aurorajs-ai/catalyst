## ADDED Requirements

### Requirement: Form model projects m2m read shape to FormControl write shape on edit

The form component's model SHALL be a `linkedSignal<{...}>(() => { ... })` whose computation derives the model value from `initial()`, replacing the prior `signal<{...}>({ ...defaults })` declaration plus the `constructor() { effect(() => { ... this.model.set(...); }) }` hydration block. The `linkedSignal` is a `WritableSignal`, so `form(this.model, ...)` consumes it unchanged with no cast.

The computation SHALL read `const init = this.initial();` and return a single object literal containing one entry per emitted control. Because `linkedSignal` has no early return, the computation runs even when `initial()` is `null`; every entry therefore coalesces the SOURCE itself (`init?.<field>`), falling back to the control default when `init` is `null`:

- For every scalar control, the entry SHALL be `<name>: init?.<name> ?? <default>` where `<default>` is the literal from `getPickModelDefault`. This form admits NO exception for a date-like type: `date`, `dateTime` and `timestamp` all take it. A `date` reads back as a bare `YYYY-MM-DD`, which is already the write-side contract shape; a `timestamp` reads back as an epoch number rather than a date string; and a `dateTime` reads back as the driver's raw offset-bearing text (`2026-08-19 22:22:57.995+00`), which BOTH of its consumers parse correctly as it stands — the datetime picker on the way in, and the server's `dateTime` write handler on the way out. Wrapping any of the three would reshape a value nothing downstream needs reshaped.
- For every scalar-`array` control carrying a relational widget but no relationship, the entry SHALL null-filter element-wise: `<name>: (init?.<name> ?? []).flatMap((v) => (v != null ? [v] : []))`.
- For every many-to-many property with a widget (primary form template only), the entry SHALL project the denormalized read `init.<plural>: TargetAggregate[]` to the normalized write `<singularName>Ids: string[]` by mapping each element to its `id`: `<singularName>Ids: (init?.<plural> ?? []).flatMap((item) => (item?.id ? [item.id] : []))`.

The form component SHALL NOT declare a `constructor()` solely for model hydration, SHALL NOT import `effect` from `@angular/core`, and SHALL import `linkedSignal` from `@angular/core`. The `signal` import SHALL be present ONLY when the form uses tabs (for `activeTab = signal<string>(...)`); a form without tabs SHALL NOT import `signal`.

The emitted `*-form.component.ts` and `*-form-embed.component.ts` SHALL import NO wire normaliser for a date-like field, under any condition: no such symbol enters the model seed, so no import gate for one exists. The presence gate that formerly added `toWireDateTime` to the `@aurora` import when a `dateTime` control was in the model SHALL NOT exist. Picker imports (`DatePicker`, `DateTimePicker`) are gated independently, on the RENDERED body rather than on the model, and are unaffected.

Seeding a date-like field directly preserves the value's provenance unchanged — it still comes from the edited record and from nothing else — so this requirement is compatible with BR-BILLER-001.

The model TYPE block (`linkedSignal<{ <name>: <valueType>; ... }>`) SHALL stay in lockstep with the `form()` schema and the emitted validators — one type line per emitted control, using the `getControlValueType` mapping. Properties NOT covered by an m2m widget pass through unchanged (`init?.<name> ?? <default>`); the embed form template carries no m2m branch (`allowManyToManyRelationShip: false`).

#### Scenario: Edit mode hydrates m2m control from the denormalized aggregate

- **WHEN** the shell passes `initial: { ..., applications: [{ id: 'uuid-1', name: 'Foo' }, { id: 'uuid-2', name: 'Bar' }] }` and `mode: 'edit'`
- **THEN** the `linkedSignal` computation returns `{ ..., applicationIds: ['uuid-1', 'uuid-2'] }`
- **AND** the rendered m2m widget (`multiple-select` / `multiple-search-select` / `async-multiple-search-select`) reflects the two selected items

#### Scenario: New mode (null source) falls back to defaults

- **WHEN** `initial()` is `null` (new mode)
- **THEN** the `linkedSignal` computation returns every entry at its control default — `''` for string-backed fields, `null` for numeric/date/enum/id fields, `false` for boolean, `[]` for array and m2m `Ids` controls
- **AND** a `dateTime` entry also yields `null`, from the same generic `?? null` coalescing as every other date-like field
- **AND** no `constructor()` runs and no `model.set(...)` is emitted

#### Scenario: Edit mode with null m2m falls back to empty array

- **WHEN** the shell passes `initial: { ..., applications: null }` and `mode: 'edit'`
- **THEN** the `linkedSignal` computation returns `{ ..., applicationIds: [] }`

#### Scenario: Aggregate without m2m widget projects scalars only

- **WHEN** an aggregate has no m2m property with a widget
- **THEN** the `linkedSignal` computation returns one `init?.<name> ?? <default>` entry per scalar control (plus the scalar-array `flatMap` entry, where applicable), with no m2m projection branch

#### Scenario: Imports drop `effect`, conditionalize `signal`, add `linkedSignal`

- **WHEN** a form component is emitted with NO tabs
- **THEN** the `@angular/core` import contains `linkedSignal` and does NOT contain `effect` or `signal`

#### Scenario: Tabs mode retains `signal` for `activeTab`

- **WHEN** a form component is emitted WITH tabs (`useFormTabs` true)
- **THEN** the `@angular/core` import contains `linkedSignal`, `computed`, and `signal` (the latter for `activeTab = signal<string>(...)`) and does NOT contain `effect`

#### Scenario: A date field is seeded directly

- **WHEN** a form component is generated for a module with a property of type `date` named `startDate`
- **THEN** the emitted model seeds it as `startDate: init?.startDate ?? null`

#### Scenario: A dateTime field is seeded directly

- **WHEN** a form component is generated for a module with a property of type `dateTime` named `issuedAt`
- **THEN** the emitted model seeds it as `issuedAt: init?.issuedAt ?? null`
- **AND** the emitted component imports no wire normaliser on account of that property

#### Scenario: A timestamp field stays raw

- **WHEN** a form component is generated for a module with a property of type `timestamp`
- **THEN** the emitted model seeds it from the read value with no normaliser applied

#### Scenario: No module imports a wire normaliser for a date-like field

- **WHEN** a form component is generated for a module carrying any combination of `date`, `dateTime` and `timestamp` properties
- **THEN** the emitted component imports no wire-normalising symbol from `@aurora`
- **AND** it still imports the picker each rendered date-like field needs, because picker imports are gated independently of the model seed

#### Scenario: An untouched dateTime control round-trips the read value unchanged

- **WHEN** an edit form seeded from a stored `dateTime` is submitted WITHOUT the user touching the datetime control
- **THEN** the mutation carries the driver's raw text exactly as the read returned it
- **AND** the persisted instant is unchanged to the millisecond, because the server's `dateTime` write handler normalises the offset-bearing text it receives

#### Scenario: A touched dateTime control submits the picker's own canonical shape

- **WHEN** the user edits the datetime control of such a form and submits
- **THEN** the mutation carries the UTC ISO timestamp the picker's `commit()` produces
- **AND** the persisted instant is the one the user picked, read back in the viewer's timezone as that same wall-clock time

## REMOVED Requirements

### Requirement: Form effect projects m2m read shape to FormControl write shape on edit

**Reason**: Replaced by "Form model projects m2m read shape to FormControl write shape on edit"
above, which is the same requirement with the `dateTime` exception to the generic model-seed rule
retired and the `toWireDateTime` import gate gone. It is expressed as a removal plus an addition, and
not as a MODIFIED block, because `openspec validate` refuses to let a MODIFIED requirement drop a
scenario the current spec still carries, and two of this requirement's scenarios are named after the
behaviour being retired: "A dateTime field is seeded through the normaliser" — whose title cannot be
made true by any body — and "A module with only date fields imports no normaliser", which the new
requirement subsumes into a single general scenario covering every date-like type. The rename from
"Form effect" to "Form model" that comes with it repairs a name left stale by
`form-model-linked-signal` (2026-06-14), which replaced the hydration `effect()` with a
`linkedSignal` in the requirement's body and in its own archive memo, but not in its title.

**Migration**: None for consumers of the spec beyond the identifier: cite the new requirement name.
The behavioural migration is the one recorded on the removed normaliser requirement below.

### Requirement: The `@aurora` frontend lib exposes exactly one date wire normaliser

**Reason**: The requirement mandated `toWireDateTime` on the premise that the raw Postgres text a
`dateTime` property reads back as had to be normalised to UTC ISO before it could enter the form
model. A browser measurement of the whole chain, run with the helper removed from a live form,
disproved the premise: the text always carries an explicit offset, so the datetime picker parses it
into the correct local wall-clock time, and the server's `dateTime` write handler normalises it on
receipt — the instant survived to the millisecond on the untouched-control path and matched the
user's pick on the touched-control path. A requirement that mandates a reshaping nothing downstream
needs cannot be amended into truth; after this change the frontend lib exposes NO date wire
normaliser at all, so the requirement is removed rather than modified. The evidence is recorded in
this change's `design.md`, section «The measurement».

**Migration**: **BREAKING** for a scaffolded application. `toWireDateTime` disappears from the
`@aurora` public surface and a hand-written import of it stops compiling. There is no replacement
symbol: seed the field directly, `<field>: init?.<field> ?? null`, which is what the generator now
emits for every date-like type. Nothing else changes — no wire shape, no stored value, no picker
behaviour. The absence of a `date` normaliser, which this requirement also asserted, is now carried
by the `Form model projects m2m read shape to FormControl write shape on edit` requirement under
`## ADDED Requirements`, which admits no date-like exception to the generic seed form. That
requirement is ADDED rather than MODIFIED for the reason design.md D5 records.
