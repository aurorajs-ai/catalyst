## ADDED Requirements

### Requirement: `secret`- and `password`-typed properties are excluded from list columns; ONLY `secret` is excluded from form fields

The generated list-column file (`<module>.columns.ts`) MUST NOT emit a column for a `secret`-typed OR a `password`-typed property. The generated detail/create form (`<module>-form.component.ts` and its `-form-embed` variant) MUST NOT emit a control for a `secret`-typed property, but MUST continue to emit a control for a `password`-typed property. Columns use the masked-read guard (`isMaskedReadProperty`: `secret` OR `password`) applied to the column-field filter; forms use the narrower `isSecretProperty` guard applied to the form-field filters (`getFormDetailFieldsProperties` / `getFormGroupFieldsProperties`). This asymmetry is deliberate (design.md D10, user-approved scope extension): a `password` is a write-collected field — the create/edit form is exactly where a human supplies it — so excluding it from forms would break account/credential creation, while a `secret` never needs a human-facing input. The guards are scoped to these frontend surfaces and do not alter backend emission.

#### Scenario: no column for a secret property

- **WHEN** the columns file is emitted for an aggregate with a `secret` property
- **THEN** the emitted `DataTableColumnDef` list SHALL NOT include an entry for that field

#### Scenario: no column for a password property

- **WHEN** the columns file is emitted for an aggregate with a `password` property
- **THEN** the emitted `DataTableColumnDef` list SHALL NOT include an entry for that field

#### Scenario: no form control for a secret property

- **WHEN** the detail/create form component is emitted for an aggregate with a `secret` property
- **THEN** the emitted form SHALL NOT include a control, label, or widget for that field
- **AND** the `-form-embed` dialog variant SHALL likewise omit it

#### Scenario: a password property's form control is NOT excluded (the asymmetry)

- **WHEN** the detail/create form component is emitted for an aggregate with a `password` property
- **THEN** the emitted form SHALL still include the control, label, and widget for that field, unchanged from pre-existing behavior
- **AND** the `-form-embed` dialog variant SHALL likewise keep it

#### Scenario: non-secret, non-password properties are unaffected

- **WHEN** an aggregate mixes `secret`, `password`, and other-typed properties
- **THEN** every other-typed property SHALL be emitted into columns and the form exactly as before
- **AND** only `secret` and `password` properties SHALL be omitted from columns
- **AND** only `secret` properties SHALL be omitted from the form
