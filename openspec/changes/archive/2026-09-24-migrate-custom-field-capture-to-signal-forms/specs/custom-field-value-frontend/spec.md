## MODIFIED Requirements

### Requirement: The generated form captures custom-field values next to the static fields

For a `hasCustomFields` module, the generated form SHALL render `<au-custom-field-capture-form>` as its own section, next to the static fields. The section's groups come from the custom-field catalog for the module's `entityType`. In edit mode it SHALL be seeded with the entity's persisted `customFieldValues`, which the detail query requests through its `relations` constraint. The custom-field values SHALL be part of the host form itself, so the host form is the ONLY source of validity and dirty state: an invalid custom field makes the host form invalid, and editing a custom field makes the host form dirty. The Save action of a `hasCustomFields` module SHALL use exactly the same gate as a module without custom fields (host form valid, host form dirty, no request in flight); no generated host combines a second validity or dirty source by hand. The create and update payloads SHALL include `customFieldValues` built from the section's submission values. A module without the flag SHALL NOT render the section or query the catalog.

#### Scenario: Create sends the captured values

- **WHEN** a user fills the static fields and a custom field in the generated create form and saves
- **THEN** the create mutation's payload carries `customFieldValues` with `{ definitionId, value }` for that field

#### Scenario: An invalid custom field blocks Save

- **WHEN** a required custom field is empty while the static fields are valid
- **THEN** the host form is invalid and the Save action is disabled

#### Scenario: A custom-field-only edit enables Save

- **WHEN** a user edits only a custom field in an otherwise untouched edit form
- **THEN** the host form is dirty and the Save action is enabled

#### Scenario: The Save gate is the same as for a form without custom fields

- **WHEN** the generated detail view, tabbed detail view and dialog of a `hasCustomFields` module are inspected
- **THEN** each Save button's disabled condition is identical to the one generated for a module without custom fields, and none reads a custom-field-specific validity or dirty value

#### Scenario: Edit shows the persisted values

- **WHEN** a user opens the edit form of an entity with a persisted custom-field value
- **THEN** the custom-field section shows that value

#### Scenario: Clearing a value sends null

- **WHEN** a user clears a previously persisted non-required custom field and saves
- **THEN** the update payload carries that definition with `value: null`

## REMOVED Requirements

### Requirement: The capture component documents that an invalid custom field blocks saving

**Reason**: The component no longer owns validity, so there is no section validity for a host to gate on. The requirement described a contract (`hostForm.valid() && customFields.valid()`) that this change removes.

**Migration**: Replaced by the ADDED requirement "The capture component documents its presentational contract". Hosts bind the component to their own form's `customFieldValues` field and gate Save on their own form only.

## ADDED Requirements

### Requirement: The capture component documents its presentational contract

The `au-custom-field-capture-form` documentation SHALL state that the component is presentational: it renders the controls and the per-field errors of a custom-field record that belongs to the HOST form, and it owns no validity, dirty state or submission of its own. It SHALL state the real reason the component did not use Signal Forms before: reading a required input while fields are initialized fails at compile time with NG8118, and enumerating the definition ids in a form schema would need exactly that. It SHALL state why the current design avoids it: the host applies one schema to every entry of the record, so no key is enumerated and no input is read when the form is built. It SHALL NOT claim that declaring a field for a key that does not exist yet fails.

#### Scenario: The JSDoc matches the new contract

- **WHEN** a developer reads the component's class documentation
- **THEN** it describes the host-owned record, names NG8118 as the reason Signal Forms was not used before, explains how applying one schema per entry avoids it, and contains no instruction to gate Save on a validity exposed by the component

### Requirement: The submitted custom-field set is identical to the pre-migration set

The set of `{ definitionId, value }` entries sent on save SHALL be computed by comparing each value with its seed (the value built from the entity's persisted values for the current catalog), exactly as before this change. An entry SHALL be sent when its value differs from the seed by content, OR when its definition is required and the value is present. A blank or whitespace-only string SHALL be sent as `null`, because `null` deletes the persisted row. An untouched optional value SHALL NOT be sent. This keeps the frontend half of BR-TOOLS-CUSTOM-FIELD-006 unchanged. The equivalence SHALL be proven by a test that runs the same cases against the pre-migration behavior and the new one.

#### Scenario: No changes

- **WHEN** a user saves an edit form without touching any custom field, and no definition is required
- **THEN** the payload's `customFieldValues` is empty

#### Scenario: Partial change

- **WHEN** a user changes one of several persisted custom-field values and saves
- **THEN** only the changed definition is sent, with its new value

#### Scenario: Clearing a text value to blank

- **WHEN** a user clears a persisted text value to an empty or whitespace-only string and saves
- **THEN** that definition is sent with `value: null`, not with the blank string

#### Scenario: Required field seeded with a persisted value

- **WHEN** a required definition already holds a persisted value and the user saves without touching it
- **THEN** that definition is sent with its persisted value

#### Scenario: Required boolean left at false

- **WHEN** a required boolean definition is left at `false` on create and the user saves
- **THEN** that definition is sent with `value: false`

#### Scenario: Untouched optional boolean

- **WHEN** an optional boolean definition is left at its default `false` on create and the user saves
- **THEN** that definition is not sent

### Requirement: Custom-field rules follow each definition in the current catalog

Each custom-field value SHALL be validated against its own definition, looked up by definition id in the catalog the host holds at that moment. A required definition SHALL be invalid when its value is `null`, an empty or whitespace-only string, or an empty array; `false` and `0` SHALL count as answered. A `select` or `multiselect` value SHALL be invalid when it references an option id that is not in the definition's option catalog. A `number` value with more decimals than the definition's `scale` SHALL NOT be invalid, because the backend rounds it. Each field SHALL show its own errors. When the catalog changes, the rules SHALL follow the new definitions without rebuilding the form.

#### Scenario: A required boolean left at false is valid

- **WHEN** a required boolean definition holds `false`
- **THEN** the field has no error and does not make the host form invalid

#### Scenario: A required multiselect with no option is invalid

- **WHEN** a required multiselect definition holds an empty selection
- **THEN** the field shows a required error and the host form is invalid

#### Scenario: An option outside the catalog is invalid

- **WHEN** a select definition holds an option id that is not in its option catalog
- **THEN** the field shows the custom-field option error and the host form is invalid

#### Scenario: A number beyond the scale is valid

- **WHEN** a number definition with scale 2 holds a value with three decimals
- **THEN** the field has no error

### Requirement: Catalog keys that arrive late or vanish behave as before

The catalog SHALL be allowed to arrive after the form is created. When it arrives or changes, every definition in it SHALL get a field seeded from the entity's persisted value, or from the type's empty value when nothing is persisted. Values the user already typed, in static fields and in custom fields that still exist, SHALL be kept. A definition that disappears from the catalog SHALL leave no field, no error and no submitted entry. When the entity itself changes (a different `initial` record), the whole form SHALL be seeded again.

#### Scenario: The catalog arrives after the user started typing

- **WHEN** a user types a value in a static field before the catalog has loaded, and the catalog then arrives
- **THEN** the static value is kept and the custom-field section shows the new definitions

#### Scenario: A late definition shows its persisted value

- **WHEN** the edit form's entity has a persisted value for a definition, and that definition arrives with the catalog after the form was created
- **THEN** the field shows the persisted value, and saving without touching it does not send that definition unless it is required

#### Scenario: A vanished definition leaves nothing behind

- **WHEN** a required definition disappears from the catalog while its field is empty
- **THEN** the host form is not invalid because of it, no field is rendered for it, and it is not sent on save

### Requirement: Translation mode disables custom fields without locking Save

While a translator edits a non-base locale of a translatable `hasCustomFields` module, the custom-field section SHALL be disabled. A disabled custom-field section SHALL NOT affect the host form's validity or dirty state, so an empty required custom field SHALL NOT block saving the translation. The save payload SHALL NOT carry `customFieldValues` in that mode.

#### Scenario: An empty required custom field does not block a translation save

- **WHEN** a translator edits a non-base locale of an entity whose required custom field is empty, and changes a translatable static field
- **THEN** the Save action is enabled

#### Scenario: A translation save sends no custom-field values

- **WHEN** a translator saves a non-base locale
- **THEN** the update payload has no `customFieldValues` key

### Requirement: The host's dirty state stays dirty after reverting an edit

Because custom-field values are part of the host form, they SHALL follow the host form's dirty semantics: once a user edits a custom field, the form stays dirty even if the value is changed back to the seed. This is the same behavior the static fields already have. Reverting a value SHALL NOT change the submitted set: a value equal to its seed is still not sent unless its definition is required and the value is present.

#### Scenario: Edit then revert keeps Save enabled

- **WHEN** a user changes an optional custom field and then restores its original value, with the rest of the form valid
- **THEN** the Save action stays enabled, and saving sends no entry for that definition
