## ADDED Requirements

### Requirement: An encrypted custom field is captured as a write-only input

The `au-custom-field-capture-form` component SHALL render an ENCRYPTED definition as a masked password input with a reveal toggle and no generate button. The input SHALL start empty in create and in edit mode: the API never returns the stored value, so there is nothing to seed it with. The generated GraphQL fragment for `customFieldValues` SHALL NOT select `valueEncrypted`, and SHALL still select `id` and `definitionId`.

The submitted set follows the existing seed comparison, with the seed of an ENCRYPTED definition being the empty string:

- a typed value is sent as `{ definitionId, value: <plaintext> }`;
- an input left empty, or typed and then cleared back to empty, is not sent, so the stored value is kept.

The form cannot clear a stored ENCRYPTED value. This is an accepted consequence: sending `null` would require telling "left empty to keep" apart from "emptied to delete", and no present need asks for it.

#### Scenario: Create sends the typed plaintext

- **WHEN** a user types `s3cr3t-Pa55` into an ENCRYPTED custom field of a create form and saves
- **THEN** the create payload's `customFieldValues` carries that definition with `value: 's3cr3t-Pa55'`

#### Scenario: Edit shows the input empty

- **WHEN** a user opens the edit form of an entity that holds a stored value for an ENCRYPTED definition
- **THEN** the input is empty and no stored value, ciphertext or plaintext, is present in the page

#### Scenario: Leaving the input empty on edit keeps the stored value

- **WHEN** a user edits another field of that entity and saves without typing in the ENCRYPTED input
- **THEN** the update payload carries no entry for the ENCRYPTED definition

#### Scenario: Typing a new value on edit replaces the stored value

- **WHEN** a user types a new value into the ENCRYPTED input of an edit form and saves
- **THEN** the update payload carries that definition with the new plaintext

#### Scenario: The fragment selects the row but not the value

- **WHEN** the generated `<Aggregate>Fields` fragment of a `hasCustomFields` module is inspected
- **THEN** its `customFieldValues` block selects `id` and `definitionId` and does not select `valueEncrypted`

### Requirement: A required encrypted field is satisfied by a stored value on edit

The client-side required rule SHALL treat a required ENCRYPTED definition as answered when the entity being edited already has a persisted value row for that definition, or when the user typed a value. The persisted rows are the entity's `customFieldValues` the edit form was seeded from. Every other type SHALL keep its existing required rule. This mirrors the backend resulting-state rule (BR-TOOLS-CUSTOM-FIELD-006): an update that does not send the value keeps the persisted row, which satisfies the requirement.

#### Scenario: A required encrypted field with a stored value does not block Save on edit

- **WHEN** a required ENCRYPTED definition has a stored value, and a user edits a static field of that entity without typing in the ENCRYPTED input
- **THEN** the host form is valid and the Save action is enabled

#### Scenario: A required encrypted field with no stored value blocks Save

- **WHEN** a required ENCRYPTED definition has no stored value, in create mode or in edit mode, and its input is empty
- **THEN** the field shows the required error and the host form is invalid

#### Scenario: Typing a value satisfies the rule

- **WHEN** a user types a value into a required ENCRYPTED input that has no stored value
- **THEN** the field has no required error
