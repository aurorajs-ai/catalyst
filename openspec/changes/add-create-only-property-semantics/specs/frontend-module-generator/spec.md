## ADDED Requirements

### Requirement: The form component locks a create-only property in edit mode

The generated `*-form.component.ts` MUST honor a `createOnly: true` property differently depending on
the EFFECTIVE mode it is operating in: the required `mode` input (`'new' | 'edit'`, the route mode,
used for the verb and the title) refined by an optional `transportMode` input (`'new' | 'edit'`, the
create/update TRANSPORT the emitted payload must honor) via `(this.transportMode() ?? this.mode())`.
`transportMode` is bound only on the standalone form, by the detail view frames
(`partials/form/view-frame.eta:139`, `partials/form/view-frame-tabbed.eta:129`), from the detail
component's `effectiveMode()`, and only for embedded-i18n aggregates. The embed form declares
`transportMode` too, but no template binds it, so its gating falls back to `mode()`. Both forms
gate on `(this.transportMode() ?? this.mode())`.

- in `new` EFFECTIVE mode the property SHALL be treated exactly as an ordinary writable property —
  rendered as a control, present in the model type and initializer, carrying every validator it would
  otherwise carry (including `required` when `nullable: false`), and counted in the visible field
  list that drives the column spans and the last-row auto-expand;
- in `edit` EFFECTIVE mode the SAME emitted component SHALL disable the control.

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

- **WHEN** the same component's effective mode (`transportMode() ?? mode()`) is `edit`
- **THEN** the emitted component SHALL apply `disabled()` to that property's path, conditioned on the effective mode
- **AND** it SHALL contain no read-only marker standing in for the disabling

#### Scenario: The property stays in the model in both modes

- **WHEN** the model type and initializer are emitted for that aggregate
- **THEN** the `createOnly` property SHALL be declared and initialized, exactly as an ordinary writable property

#### Scenario: The property counts toward the layout

- **WHEN** the column spans and the last-row auto-expand are computed for the form body
- **THEN** the `createOnly` property SHALL be part of the visible field list, unlike a `readOnly` property, which is filtered out

### Requirement: The emitted save payload omits a create-only property in edit mode

The generated form MUST OMIT a `createOnly` property's key from the object it emits on `save` when
the EFFECTIVE mode (`transportMode() ?? mode()`) is `edit`, and MUST include it when the effective
mode is `new`. The emitted payload SHALL omit the key entirely in edit mode; it MUST NOT carry the
key with a `null`, `undefined` or empty-string value.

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

### Requirement: The embed form gates its parent-FK injection by the same effective mode

The generated embed form component (`*-form-embed.component.ts`) MUST gate the parent id it injects
into the emitted payload — as the many-to-one FK property linking the nested record to its parent —
by the same effective mode as every other `createOnly` property, when that FK property is ITSELF
`createOnly: true`: injected when the effective mode (`transportMode() ?? mode()`) is `new`, omitted
when it is `edit`. An aggregate whose parent FK does not declare `createOnly` keeps injecting it in
every effective mode, unchanged.

A `createOnly` FK reaches this state only through a many-to-one relationship (`type: 'id'` plus a
`relationship` block): the schema loader refuses `createOnly` on every `relationship`-TYPED property
(many-to-many, or a one-to-many/one-to-one navigation property), so the flag can never land on a
property with no scalar field-schema entry for the runtime guard to attach to.

#### Scenario: New-mode payload still injects the parent FK

- **WHEN** the embed form's effective mode is `new` and its parent FK property declares `createOnly: true`
- **THEN** the emitted payload SHALL include the parent FK with the current parent's id

#### Scenario: Edit-mode payload omits the create-only parent FK

- **WHEN** the embed form's effective mode is `edit` and its parent FK property declares `createOnly: true`
- **THEN** the emitted payload SHALL NOT include the parent FK key

#### Scenario: A non-create-only parent FK is unaffected

- **WHEN** the embed form's parent FK property does not declare `createOnly`
- **THEN** the emitted payload SHALL include the parent FK in every effective mode, exactly as before this capability existed
