## MODIFIED Requirements

### Requirement: Una definición de campo personalizado pertenece a exactamente un grupo y declara un tipo del conjunto soportado

A `custom_field_definition` SHALL belong to exactly one `custom_field_group` (BR-TOOLS-CUSTOM-FIELD-001) and SHALL declare a `type` from the supported set: `text`, `number`, `date`, `boolean`, `select`, `multiselect`, `encrypted`. A type outside that set MUST be rejected when the definition is created or edited.

`encrypted` is the type for a value that must be stored as ciphertext and never returned by the API, such as a credential. Its storage and read contract is owned by `custom-field-value-generation`, and its capture by `custom-field-value-frontend`.

#### Scenario: Crear una definición sin grupo se rechaza

- **WHEN** an administrator tries to create a `custom_field_definition` without `groupId`
- **THEN** the admin API rejects the operation with a validation error

#### Scenario: Crear una definición con un tipo fuera del conjunto soportado se rechaza

- **WHEN** an administrator tries to create a definition with `type: 'json'` (outside the supported set)
- **THEN** the admin API rejects the operation with a validation error

#### Scenario: An encrypted definition is accepted

- **WHEN** an administrator creates a definition with `type: ENCRYPTED` in a group
- **THEN** the admin API creates it, and reading it back returns `type: ENCRYPTED`
