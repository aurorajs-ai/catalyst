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

### Requirement: The generated form model seeds a date field per its type

The emitted `*-form.component.ts` and `*-form-embed.component.ts` SHALL seed the form model from the
record being edited as follows: a property of type `date` SHALL be seeded directly from the read
value, with no wrapper, falling back to `null` when absent; a property of type `dateTime` SHALL be
seeded through `toWireDateTime`; a property of type `timestamp` SHALL remain seeded raw, because its
runtime value is an epoch number rather than a date string.

The normaliser import SHALL be gated by presence: the component SHALL import `toWireDateTime` when
and only when a rendered field is of type `dateTime`.

Seeding a `date` directly preserves the value's provenance unchanged — it still comes from the
edited record and from nothing else — so this requirement is compatible with BR-BILLER-001.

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
