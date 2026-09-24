## MODIFIED Requirements

### Requirement: El tipo de la definición determina la columna de valor tipada usada

Each value persisted in the value table SHALL be stored in the typed column that matches the `type` of its `custom_field_definition`: `text→value_text`, `number→value_number`, `date→value_date`, `boolean→value_boolean`, `select→value_option_id`, `multiselect→value_option_ids`, `encrypted→value_encrypted`. A value SHALL NOT be persisted in more than one value column at the same time for the same row.

`value_encrypted` is a dedicated column of the property type `encrypted`: an unbounded text column that holds ciphertext. It carries no index, like `value_text`. An ENCRYPTED value SHALL NOT be stored in `value_text`, because masking applies per column and would then hide every TEXT value too.

#### Scenario: Un valor de tipo boolean se persiste en value_boolean

- **WHEN** the value `true` is saved for a definition with `type: boolean`
- **THEN** the value persists in `value_boolean` and every other value column of that row stays `null`

#### Scenario: Un valor de tipo date se persiste en value_date

- **WHEN** a date value is saved for a definition with `type: date`
- **THEN** the value persists in `value_date` and every other value column stays `null`

#### Scenario: An encrypted value is persisted in value_encrypted

- **WHEN** a string value is saved for a definition with `type: encrypted`
- **THEN** the row holds a value in `value_encrypted` and every other value column, `value_text` included, stays `null`

#### Scenario: The value table of every hasCustomFields module has the column

- **WHEN** a module that declares `hasCustomFields: true` is generated
- **THEN** its value table declares a nullable `value_encrypted` text column with no index, and its GraphQL value type declares a nullable `valueEncrypted` field

### Requirement: Each submitted value is validated against its definition, failing closed, before any write

Every submitted value SHALL be validated through `IToolsCustomFieldDefinitionReader`, scoped to the module's `entityType` (its `aggregateName`), before any row is written. The generated code reaches `tools` only through that port (HR-BRIDGES-002).

A `definitionId` that does not exist, is soft-deleted, or belongs to a group not associated with the `entityType` MUST be rejected (BR-TOOLS-CUSTOM-FIELD-004). Each non-null value SHALL be routed to exactly one typed column according to the definition's `type`, and every other value column of that row SHALL be `null`:

- **TEXT:** a primitive (string, number or boolean) is stored as text. An object or array is rejected.
- **NUMBER:** the value must be numeric and is rounded to the definition's `scale` before persisting. A non-numeric value is rejected.
- **DATE:** the value must be a parseable date. An unparseable value is rejected.
- **BOOLEAN:** the value must be a boolean. Any other type is rejected.
- **SELECT:** the value must be one option id that belongs to the definition's active options (`listActiveOptionIds`). Any other value is rejected.
- **MULTISELECT:** the value must be an array of option ids, each belonging to the definition's active options. Any other value is rejected.
- **ENCRYPTED:** the value must be a string. It is stored as ciphertext, encrypted exactly once. Any other type is rejected.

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

#### Scenario: A non-string encrypted value is rejected

- **WHEN** the value `12345` or `{ "a": 1 }` is saved for an ENCRYPTED definition
- **THEN** the operation fails with a 400 naming the definition key and nothing is written

#### Scenario: An option from another definition is rejected

- **WHEN** a SELECT value carries an option id that belongs to a different definition, or to a soft-deleted option
- **THEN** the operation fails with a 400 naming the definition key and nothing is written

#### Scenario: A duplicated definition in one payload is rejected

- **WHEN** `customFieldValues` contains two items with the same `definitionId`
- **THEN** the operation fails with a 400 naming that id

## ADDED Requirements

### Requirement: An encrypted value is stored as ciphertext, never read back by the API, and recoverable server-side

A value submitted for an ENCRYPTED definition through the generated create or update-by-id SHALL be persisted in `value_encrypted` as ciphertext under the framework's RSA key pair, never as the plaintext. It SHALL be encrypted exactly once per write: the stored value SHALL decrypt to the submitted plaintext, not to another ciphertext.

No read of the API SHALL return the stored value, neither the ciphertext nor the plaintext: not the `customFieldValues` relation of find-by-id, get or paginate, over GraphQL or REST, and not a GraphQL document that selects `valueEncrypted` explicitly, which receives `null`. The rest of the row (`id`, `definitionId`) SHALL still be returned, so a client can tell that a value exists.

Server-side code SHALL recover the plaintext by reading the row through the module's value repository, which returns the stored column without read masking, and decrypting it with `Crypt.decryptWithAuroraPrivateKey`.

An update that does not submit the ENCRYPTED definition SHALL leave its stored value byte-identical, and SHALL count it as present for the required check (BR-TOOLS-CUSTOM-FIELD-006, case 4). A submitted `null` deletes the row, like any other type.

#### Scenario: The stored value is ciphertext that decrypts to the plaintext

- **WHEN** a parent is created with the value `s3cr3t-Pa55` for an ENCRYPTED definition, and its value row is read back through the value repository
- **THEN** the stored `valueEncrypted` differs from `s3cr3t-Pa55`, and `Crypt.decryptWithAuroraPrivateKey` over it returns `s3cr3t-Pa55`

#### Scenario: The value is not returned by any read

- **WHEN** the same parent is read with find-by-id, get and paginate, with `relations: { customFieldValues: true }`, over GraphQL (selecting `valueEncrypted`) and over REST
- **THEN** each response carries the value row with its `id` and `definitionId`, and `valueEncrypted` is `null` or absent in every one of them

#### Scenario: An update without the value keeps it

- **WHEN** a parent holding a stored ENCRYPTED value is updated by id with a change to a static field and no entry for that definition
- **THEN** the stored `valueEncrypted` is byte-identical to its value before the update

#### Scenario: A required encrypted value persisted earlier satisfies the required check

- **WHEN** an ENCRYPTED definition is required, a parent already holds a value for it, and an update by id sends no `customFieldValues`
- **THEN** the update succeeds and the stored value is unchanged

#### Scenario: A new plaintext replaces the stored value

- **WHEN** an update by id submits a new plaintext for an ENCRYPTED definition that already holds a value
- **THEN** the single value row decrypts to the new plaintext
