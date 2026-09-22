## RENAMED Requirements

- FROM: `### Requirement: Los campos `required` se validan al enviar los valores de la entidad`
- TO: `### Requirement: Required custom fields are enforced when the entity is saved`

## MODIFIED Requirements

### Requirement: Required custom fields are enforced when the entity is saved

A `custom_field_definition` with `required: true` SHALL be enforced inside the parent entity's generated `create` and `updateById` operations, atomically with the parent's own write. The required set is every `required: true` definition of the groups associated with the entity's `entityType` (fail-closed association, BR-TOOLS-CUSTOM-FIELD-004).

- **Create:** a `create` whose `customFieldValues` omits a required definition, or sends it as `null` or as an empty array, MUST be rejected with a 400. Nothing is written, neither the parent row nor any value row.
- **Update:** on `updateById`, the required check SHALL evaluate the RESULTING state: the values already persisted for the entity, merged with the submitted values (a submitted value replaces its persisted one; a submitted `null` removes it). An update whose resulting state lacks a required definition MUST be rejected with a 400 and write nothing. This applies even when the update does not touch custom fields. The owner accepts the consequence: once a new required definition is created, existing records cannot be updated until that field is filled.

This requirement replaces the previous v1 behavior, where required values were checked only at a separate value-submission boundary and never atomically with the parent's create. Business rule to be crystallized post-archive as a new `tools/custom-field` rule.

#### Scenario: Falta un valor requerido en el envío

- **WHEN** a client calls the generated create of an entity whose associated groups contain a required definition, and `customFieldValues` omits it
- **THEN** the mutation fails with a 400 that names the missing definition key
- **AND** neither the parent row nor any value row exists afterwards

#### Scenario: Create with a null or empty value for a required definition is rejected

- **WHEN** the create submits the required definition with `value: null`, or with `value: []` for a multiselect
- **THEN** the mutation fails with a 400, exactly as if the definition had been omitted

#### Scenario: Un campo no requerido puede omitirse

- **WHEN** the create omits a definition with `required: false`
- **THEN** the mutation succeeds and no value row is written for that definition

#### Scenario: Update that does not touch a persisted required value is accepted

- **WHEN** an entity already has a persisted value for its only required definition and an `updateById` changes only a static field without sending `customFieldValues`
- **THEN** the update succeeds because the resulting state still contains the required value

#### Scenario: Update that clears a required value is rejected

- **WHEN** an `updateById` submits `{ definitionId: <required>, value: null }`
- **THEN** the update fails with a 400 and both the parent row and the persisted value remain unchanged

#### Scenario: A required definition created after the record blocks its updates until filled

- **WHEN** a new required definition is associated with the entity type after a record was created, and that record is updated without providing a value for it
- **THEN** the update fails with a 400 naming the new definition
- **AND** the same update succeeds once it includes a value for that definition

## ADDED Requirements

### Requirement: The generated create and updateById accept custom-field values in the parent's own payload

For a module with `hasCustomFields: true`, the generated create input and update-by-id input SHALL expose an optional field `customFieldValues: [<Bc><Module>CustomFieldValueInput!]`. Each item is `{ definitionId: ID!, value: JSON }`. The REST create and update-by-id DTOs SHALL document the same field, and both transports SHALL reach the same handler.

The parent's write and every value write SHALL happen in one database transaction. Any rejection, whether a validation failure, a missing required value or a database error, MUST leave no parent row and no value row changed. The output type SHALL remain the typed `<Aggregate>CustomFieldValue`. A module without `hasCustomFields` SHALL NOT gain the input field or the input type.

#### Scenario: Create persists the parent and its values together

- **WHEN** a client calls the generated create with valid `customFieldValues` for two definitions
- **THEN** the parent row and two value rows exist, each value row pointing at the parent's id and at its `definitionId`

#### Scenario: A failure in any value rolls back the parent

- **WHEN** a create carries one valid value and one value for an unknown `definitionId`
- **THEN** the mutation fails and neither the parent row nor the valid value row exists

#### Scenario: The transaction reaches the table-i18n companion row

- **WHEN** a `hasCustomFields` module with `i18nStrategy: table` is created with an invalid custom-field value
- **THEN** the mutation fails and neither the base row nor its translation companion row exists

#### Scenario: A module without the flag keeps its input unchanged

- **WHEN** a module does not declare `hasCustomFields`
- **THEN** its generated create and update-by-id inputs have no `customFieldValues` field, and no `<Bc><Module>CustomFieldValueInput` type is emitted

### Requirement: Each submitted value is validated against its definition, failing closed, before any write

Every submitted value SHALL be validated through `IToolsCustomFieldDefinitionReader`, scoped to the module's `entityType` (its `aggregateName`), before any row is written. The generated code reaches `tools` only through that port (HR-BRIDGES-002).

A `definitionId` that does not exist, is soft-deleted, or belongs to a group not associated with the `entityType` MUST be rejected (BR-TOOLS-CUSTOM-FIELD-004). Each non-null value SHALL be routed to exactly one typed column according to the definition's `type`, and every other value column of that row SHALL be `null`:

- **TEXT:** a primitive (string, number or boolean) is stored as text. An object or array is rejected.
- **NUMBER:** the value must be numeric and is rounded to the definition's `scale` before persisting. A non-numeric value is rejected.
- **DATE:** the value must be a parseable date. An unparseable value is rejected.
- **BOOLEAN:** the value must be a boolean. Any other type is rejected.
- **SELECT:** the value must be one option id that belongs to the definition's active options (`listActiveOptionIds`). Any other value is rejected.
- **MULTISELECT:** the value must be an array of option ids, each belonging to the definition's active options. Any other value is rejected.

The same `definitionId` MUST NOT appear twice in one payload. This validation lives in ONE generated place per module, which both create and update-by-id use. Rejections carry two distinct status codes, by cause: a validation rejection (wrong type, foreign option, duplicated definitionId in the payload) SHALL be a 400 naming the definition key; a `definitionId` that does not RESOLVE (unknown, soft-deleted or unassociated with the entity type) SHALL be rejected with a 404 naming the id — resolution happens through `IToolsCustomFieldDefinitionReader.resolveDefinition`, which fails closed with `NotFoundException` before any type routing runs. A duplicated `definitionId` is a 400 naming that id, since duplication is a payload-shape defect, not an unresolved reference.

#### Scenario: An unknown definition is rejected

- **WHEN** a payload references a `definitionId` that does not exist
- **THEN** the operation fails with a 404 naming the id and nothing is written

#### Scenario: A definition from a group not associated with the entity is rejected

- **WHEN** a payload for entity A references a definition whose group lists only entity B in `entity_types`
- **THEN** the operation fails with a 404 naming the id and nothing is written

#### Scenario: A number is rounded to the definition scale

- **WHEN** the value `33.3333` is saved for a NUMBER definition with `scale: 2`
- **THEN** the persisted `valueNumber` is `33.33` and every other value column is `null`

#### Scenario: A value of the wrong type is rejected

- **WHEN** the value `"abc"` is saved for a NUMBER definition, or the value `{ "a": 1 }` for a TEXT definition
- **THEN** the operation fails with a 400 naming the definition key

#### Scenario: An option from another definition is rejected

- **WHEN** a SELECT value carries an option id that belongs to a different definition, or to a soft-deleted option
- **THEN** the operation fails with a 400 naming the definition key and nothing is written

#### Scenario: A duplicated definition in one payload is rejected

- **WHEN** `customFieldValues` contains two items with the same `definitionId`
- **THEN** the operation fails with a 400 naming that id

### Requirement: Update upserts submitted values by definition and leaves the rest untouched

On `updateById` of a `hasCustomFields` module, each submitted item SHALL be applied to the row identified by (parent, `definitionId`):

- a non-null value inserts or updates that row;
- `value: null` deletes that row;
- a definition that is not submitted keeps its persisted row unchanged.

Omitting `customFieldValues` altogether SHALL leave every value row unchanged.

#### Scenario: A resubmitted value updates its row without duplicating it

- **WHEN** an update submits a new value for a definition that already has a persisted value
- **THEN** that single row holds the new value and no second row exists for the pair

#### Scenario: Null deletes the value row

- **WHEN** an update submits `{ definitionId, value: null }` for a non-required definition with a persisted value
- **THEN** the value row for that pair no longer exists

#### Scenario: Unsubmitted definitions are untouched

- **WHEN** an entity has persisted values for definitions D1 and D2 and an update submits only D1
- **THEN** D2's persisted value is unchanged

### Requirement: Bulk create and upsert reject custom-field values

For a `hasCustomFields` module, this requirement applies to the `createBatch` and `upsert` operations the module generates — a table-i18n module generates no `upsert`, so there the requirement applies to `createBatch` alone. Whichever of the two exist share the input types that carry `customFieldValues`, but SHALL NOT persist custom-field values. Any item with a non-empty `customFieldValues` MUST be rejected with a 400, and nothing is written. Values are never silently dropped. These operations SHALL NOT run the required check; the programmatic write path is out of scope.

#### Scenario: Bulk create with values is rejected

- **WHEN** a client calls the generated bulk create with one item carrying a non-empty `customFieldValues`
- **THEN** the mutation fails with a 400 and no row of the batch is written

#### Scenario: Bulk create without values keeps working

- **WHEN** a client calls the generated bulk create with items that carry no `customFieldValues`
- **THEN** the rows are created, even if the entity type has required definitions

### Requirement: customFieldValues is read as an ordinary eager-loaded relation

`customFieldValues` SHALL be served like any other generated one-to-many relation: loaded when the query's `relations` block requests it, with no dedicated field resolver. Its GraphQL output field SHALL be the nullable list `[<Aggregate>CustomFieldValue]`. The resolver-stub template that returned an empty list SHALL NOT be generated any more.

#### Scenario: Requesting the relation returns the persisted values

- **WHEN** a client calls the generated find-by-id with `constraint: { relations: { customFieldValues: true } }` on an entity with two persisted values
- **THEN** the response's `customFieldValues` holds those two rows with their typed columns

#### Scenario: Not requesting the relation does not fail

- **WHEN** a client selects `customFieldValues` in the GraphQL document but does not request the relation
- **THEN** the field resolves to `null` without a non-null violation, and the rest of the record is returned

#### Scenario: No stub resolver is generated

- **WHEN** a `hasCustomFields` module is generated
- **THEN** no `<bc>-<module>-custom-field-value.resolver.ts` file is emitted
