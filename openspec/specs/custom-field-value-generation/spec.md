# custom-field-value-generation Specification

## Purpose
TBD - created by archiving change add-custom-fields. Update Purpose after archive.
## Requirements

### Requirement: Activar el flag opt-in genera una tabla de valores propia con relación de primera clase

Un agregado consumidor que activa el flag opt-in de campos personalizados SHALL obtener, mediante generación, una tabla de valores propia (`<entidad>_custom_field_value`) con una fila por (entidad, definición) y una relación `customFieldValues` de primera clase, consumible por el Query DSL como cualquier otra relación `to-many` generada (EXISTS-style en `where`, carga en `relations`). Un agregado que NO activa el flag NO SHALL ver ningún cambio en su esquema, código generado o comportamiento de consulta.

#### Scenario: Activar el flag genera la relación customFieldValues

- **WHEN** un agregado activa el flag opt-in y se regenera
- **THEN** el agregado expone una relación `customFieldValues` consultable con `where: { customFieldValues: { ... } }` y `relations: { customFieldValues: true }`

#### Scenario: No activar el flag no cambia nada

- **WHEN** un agregado no activa el flag opt-in
- **THEN** su esquema, código generado y comportamiento de consulta permanecen idénticos a los de antes de introducir la capacidad

### Requirement: La tabla de valores tiene una FK real al agregado padre

La tabla `<entidad>_custom_field_value` generada SHALL declarar una foreign key real de tipo `uuid` hacia la fila padre de la entidad que activó el flag, garantizando integridad referencial nativa de Postgres (a diferencia de un modelo polimórfico sin FK). Borrar la fila padre SHALL comportarse según la política de borrado estándar del agregado (soft-delete vía `deletedAt`, sin huérfanos accesibles por el Query DSL).

#### Scenario: Un valor sin fila padre válida es rechazado

- **WHEN** se intenta persistir una fila de `<entidad>_custom_field_value` referenciando un `parentId` inexistente
- **THEN** la operación falla por violación de integridad referencial

#### Scenario: Borrar (soft-delete) el padre no deja valores huérfanos accesibles

- **WHEN** se hace soft-delete de una fila padre que tiene valores de campos personalizados asociados
- **THEN** esos valores dejan de ser accesibles a través de las consultas estándar del agregado padre, igual que el resto de sus relaciones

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

### Requirement: Una sola fila de valor por (padre, definición)

La tabla `<entidad>_custom_field_value` SHALL declarar una restricción **UNIQUE (`<padre>Id`, `definitionId`)**: existe como máximo una fila de valor por cada par (entidad padre, definición). Reenviar un valor para el mismo par SHALL actualizar la fila existente (upsert), nunca insertar una fila duplicada. Esto preserva la semántica funcionalmente `to-one` de la que dependen el filtrado EXISTS y la resolución.

#### Scenario: Reenviar un valor para el mismo par actualiza, no duplica

- **WHEN** se guarda un segundo valor para la misma (entidad, definición) que ya tenía un valor
- **THEN** la fila existente se actualiza y no se crea una segunda fila para ese par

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

### Requirement: Los valores heredan los permisos de la entidad padre

Ningún valor de campo personalizado SHALL tener control de acceso propio (ACL por campo). El acceso de lectura/escritura a una fila de `<entidad>_custom_field_value` SHALL depender exclusivamente del permiso que el usuario ya tiene sobre la entidad padre: quien puede leer/editar la entidad puede leer/editar sus campos personalizados, y quien no puede, no accede a ninguno de sus valores.

#### Scenario: Quien no tiene permiso sobre la entidad padre no ve sus valores personalizados

- **WHEN** un usuario sin permiso de lectura sobre una entidad consulta esa entidad (o intenta acceder a sus valores de campos personalizados directamente)
- **THEN** la petición se rechaza igual que se rechazaría el acceso a cualquier otro campo de esa entidad, sin excepción para los campos personalizados

#### Scenario: Quien tiene permiso de edición sobre la entidad padre puede editar sus valores personalizados

- **WHEN** un usuario con permiso de edición sobre una entidad actualiza uno de sus valores de campo personalizado
- **THEN** la operación se acepta sin requerir un permiso adicional específico del campo

### Requirement: La definición de campo personalizado es resoluble desde el agregado consumidor sin acoplar sus capas internas

Un agregado consumidor SHALL poder resolver los metadatos de una `custom_field_definition` (para validar el tipo del valor entrante, fusionar columnas de búsqueda, etc.) sin que su capa `@app` importe directamente la capa `@app` del BC `tools` (HR-BRIDGES-001). El mecanismo concreto de materialización de esa referencia cross-BC es una decisión de diseño; el requisito observable es que la resolución exista y sea correcta, no roto el aislamiento entre BCs.

#### Scenario: El agregado consumidor valida un valor entrante contra la definición

- **WHEN** el agregado consumidor recibe un valor para persistir en su tabla de campos personalizados
- **THEN** puede resolver el `type`/`scale`/`required` de la definición correspondiente para validar el valor, sin que su código de aplicación importe módulos internos de `tools`

#### Scenario: Una definición desactivada o inexistente es detectada

- **WHEN** el agregado consumidor intenta resolver una `definitionId` que no existe (o pertenece a un grupo no asociado a esa entidad)
- **THEN** la resolución falla de forma explícita en lugar de asumir un valor por defecto silencioso

### Requirement: Los cambios de metadatos no destruyen valores existentes (lifecycle)

Ningún cambio de metadatos SHALL destruir valores ya persistidos. Hacer soft-delete de una definición con valores vivos SHALL retener los valores y marcar la definición inactiva (dejan de aflorar en consultas/formularios, pero no se borran). Desasociar un `custom_field_group` de una entidad (`custom_field_group_entity`) SHALL retener los valores existentes de esa entidad para las definiciones del grupo y dejar de aflorarlos; re-asociar el grupo SHALL volver a mostrarlos. La destrucción de valores huérfanos es una acción administrativa deliberada y separada, fuera de v1.

#### Scenario: Soft-delete de una definición con valores retiene los valores

- **WHEN** se hace soft-delete de una definición que tiene valores persistidos
- **THEN** los valores no se borran; la definición queda inactiva y sus valores dejan de aflorar en formularios/consultas

#### Scenario: Desasociar un grupo de una entidad no borra sus valores

- **WHEN** se desasocia un grupo de la entidad A que tenía valores para definiciones de ese grupo
- **THEN** los valores de A se retienen (no se borran) y dejan de aflorar; re-asociar el grupo vuelve a mostrarlos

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
