## RENAMED Requirements

- FROM: `### Requirement: `secret`- and `password`-typed properties are excluded from list columns; ONLY `secret` is excluded from form fields`
- TO: `### Requirement: `secret`-, `password`- and `encrypted`-typed properties are excluded from list columns; ONLY `secret` is excluded from form fields`

## MODIFIED Requirements

### Requirement: `secret`-, `password`- and `encrypted`-typed properties are excluded from list columns; ONLY `secret` is excluded from form fields

The generated list-column file (`<module>.columns.ts`) MUST NOT emit a column for a `secret`-typed, a `password`-typed OR an `encrypted`-typed property. The generated detail/create form (`<module>-form.component.ts` and its `-form-embed` variant) MUST NOT emit a control for a `secret`-typed property, but MUST continue to emit a control for a `password`-typed or an `encrypted`-typed property. Columns use the masked-read guard (`isMaskedReadProperty`: `secret`, `password` or `encrypted`) applied to the column-field filter; forms use the narrower `isSecretProperty` guard applied to the form-field filters (`getFormDetailFieldsProperties` / `getFormGroupFieldsProperties`). This asymmetry is deliberate (design.md D10, user-approved scope extension): a `password` is a write-collected field — the create/edit form is exactly where a human supplies it — so excluding it from forms would break account/credential creation, while a `secret` never needs a human-facing input. An `encrypted` value is write-collected for the same reason as a `password`: a human supplies the third-party credential the server later decrypts. The guards are scoped to these frontend surfaces and do not alter backend emission.

#### Scenario: no column for a secret property

- **WHEN** the columns file is emitted for an aggregate with a `secret` property
- **THEN** the emitted `DataTableColumnDef` list SHALL NOT include an entry for that field

#### Scenario: no column for a password property

- **WHEN** the columns file is emitted for an aggregate with a `password` property
- **THEN** the emitted `DataTableColumnDef` list SHALL NOT include an entry for that field

#### Scenario: no column for an encrypted property

- **WHEN** the columns file is emitted for an aggregate with an `encrypted` property
- **THEN** the emitted `DataTableColumnDef` list SHALL NOT include an entry for that field

#### Scenario: no form control for a secret property

- **WHEN** the detail/create form component is emitted for an aggregate with a `secret` property
- **THEN** the emitted form SHALL NOT include a control, label, or widget for that field
- **AND** the `-form-embed` dialog variant SHALL likewise omit it

#### Scenario: a password property's form control is NOT excluded (the asymmetry)

- **WHEN** the detail/create form component is emitted for an aggregate with a `password` property
- **THEN** the emitted form SHALL still include the control, label, and widget for that field, unchanged from pre-existing behavior
- **AND** the `-form-embed` dialog variant SHALL likewise keep it

#### Scenario: an encrypted property's form control is NOT excluded

- **WHEN** the detail/create form component is emitted for an aggregate with an `encrypted` property
- **THEN** the emitted form SHALL include a control, label, and widget for that field
- **AND** the `-form-embed` dialog variant SHALL likewise keep it

#### Scenario: non-secret, non-password properties are unaffected

- **WHEN** an aggregate mixes `secret`, `password`, `encrypted`, and other-typed properties
- **THEN** every other-typed property SHALL be emitted into columns and the form exactly as before
- **AND** only `secret`, `password` and `encrypted` properties SHALL be omitted from columns
- **AND** only `secret` properties SHALL be omitted from the form

## ADDED Requirements

### Requirement: An `encrypted` property emits a write-only masked input with omit-on-empty edit semantics

The form component (`<module>-form.component.ts` and its `-form-embed` variant) SHALL emit, for every `encrypted` property, the shared `<aurora-password-input>` component with its generate button disabled and with no password-strength meter. The value is a credential chosen by a third party, so neither generating one nor scoring its strength applies. The field label, required marker and validation errors are emitted outside the component, exactly as for a `password` field.

The control's initial value SHALL be empty in both modes, because the read documents never carry an `encrypted` value.

In edit mode, an empty `encrypted` value SHALL be treated as "keep the stored value": the emitted save payload SHALL omit the key entirely, never send `''` or `null` for it. A non-empty value SHALL be sent as typed, and the backend encrypts it.

The client-side `required` validator of a non-nullable `encrypted` property SHALL apply in create mode only. In edit mode an empty value is valid, since it means "unchanged".

This behavior is scoped to `encrypted`. The `password` form control, its validators and its payload SHALL NOT change.

#### Scenario: the encrypted field renders a masked input without generator or meter

- **WHEN** the form component is emitted for an aggregate with an `encrypted` property
- **THEN** the template SHALL emit `<aurora-password-input>` bound to that field with the generate button disabled
- **AND** it SHALL NOT emit a password-strength meter for that field

#### Scenario: edit with an empty encrypted value omits the key

- **GIVEN** a form in edit mode whose `encrypted` control is empty
- **WHEN** the user submits the form
- **THEN** the emitted save payload SHALL NOT contain the `encrypted` key

#### Scenario: edit with a new value sends it

- **GIVEN** a form in edit mode whose `encrypted` control holds a non-empty value
- **WHEN** the user submits the form
- **THEN** the emitted save payload SHALL carry that value under the `encrypted` key

#### Scenario: create sends the value

- **GIVEN** a form in create mode whose `encrypted` control holds a value
- **WHEN** the user submits the form
- **THEN** the emitted save payload SHALL carry that value

#### Scenario: required blocks an empty value in create mode

- **GIVEN** a non-nullable `encrypted` property
- **WHEN** the form is in create mode with the control empty
- **THEN** the form SHALL be invalid

#### Scenario: required does not block an empty value in edit mode

- **GIVEN** a non-nullable `encrypted` property
- **WHEN** the form is in edit mode with the control empty
- **THEN** that control SHALL NOT make the form invalid

#### Scenario: the password form is unchanged

- **WHEN** the form component is emitted for an aggregate with a `password` property and no `encrypted` property
- **THEN** the emitted form SHALL be byte-identical to the one emitted before this change
