## ADDED Requirements

### Requirement: The form component locks a create-only property in edit mode

The generated `*-form.component.ts` MUST honor a `createOnly: true` property differently in each of
the two modes it already receives through its required `mode` input:

- in `new` mode the property SHALL be treated exactly as an ordinary writable property — rendered as
  a control, present in the model type and initializer, carrying every validator it would otherwise
  carry (including `required` when `nullable: false`), and counted in the visible field list that
  drives the column spans and the last-row auto-expand;
- in `edit` mode the SAME emitted component SHALL disable the control.

Disabling SHALL be emitted through the form library's `disabled()` primitive, alongside the existing
conditional `disabled()` statement the generator already emits for non-i18n fields in translation
mode. A read-only marker MUST NOT be used instead: it was MEASURED in this project that the
read-only marker is silently dropped on non-native controls, so the field would stay editable with
no error anywhere.

The property SHALL remain in the model type and initializer in BOTH modes, so the current value is
displayed in edit mode rather than vanishing from the form.

There SHALL be exactly ONE emitted component for both modes — the generator MUST NOT emit a second,
edit-specific form component or a second model shape.

#### Scenario: New mode renders an enabled, validated control

- **WHEN** the form component is emitted for an aggregate with a non-nullable `createOnly` property and rendered in `new` mode
- **THEN** the control SHALL be rendered and enabled
- **AND** its `required` validator, its visual required marker and its `aria-required` attribute SHALL be present

#### Scenario: Edit mode disables the control through `disabled()`

- **WHEN** the same component is rendered in `edit` mode
- **THEN** the emitted component SHALL apply `disabled()` to that property's path, conditioned on the mode
- **AND** it SHALL contain no read-only marker standing in for the disabling

#### Scenario: The property stays in the model in both modes

- **WHEN** the model type and initializer are emitted for that aggregate
- **THEN** the `createOnly` property SHALL be declared and initialized, exactly as an ordinary writable property

#### Scenario: The property counts toward the layout

- **WHEN** the column spans and the last-row auto-expand are computed for the form body
- **THEN** the `createOnly` property SHALL be part of the visible field list, unlike a `readOnly` property, which is filtered out

### Requirement: The emitted save payload omits a create-only property in edit mode

The generated form MUST OMIT a `createOnly` property's key from the object it emits on `save` when
the mode is `edit`, and MUST include it when the mode is `new`. The emitted payload SHALL omit the
key entirely in edit mode; it MUST NOT carry the key with a `null`, `undefined` or empty-string
value.

Omitting is normative, not cosmetic. MEASURED: the template emits the WHOLE model today, so without
this exclusion an edit would send a field the update input no longer declares — a GraphQL
unknown-field validation error over GraphQL, and the pipeline's `400` over REST. Sending an explicit
`null` would fail as well, because the pipeline enforces `nullable: false` on a key that is present.

The same behavior SHALL apply to the embed form component, which shares the model and the save
contract.

#### Scenario: Edit-mode payload omits the key

- **WHEN** the generated form emits its `save` payload in `edit` mode for an aggregate with a `createOnly` property
- **THEN** the payload object SHALL NOT contain that property as a key

#### Scenario: New-mode payload carries the key

- **WHEN** the same form emits its `save` payload in `new` mode
- **THEN** the payload object SHALL contain that property with the value the user supplied

#### Scenario: The key is omitted, never nulled

- **WHEN** the edit-mode payload is emitted
- **THEN** the property SHALL NOT appear with a `null`, `undefined` or empty-string value

#### Scenario: Embed form applies the same exclusion

- **WHEN** the embed form component is emitted for the same aggregate
- **THEN** it SHALL omit the key from its edit-mode payload exactly as the standalone form

#### Scenario: An aggregate without the flag emits an unchanged payload

- **WHEN** the form component is emitted for an aggregate declaring no `createOnly` property
- **THEN** the emitted `save` payload SHALL be identical to the one emitted before this capability existed
