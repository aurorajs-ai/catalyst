# custom-field-search Specification

## Purpose
TBD - created by archiving change add-custom-fields. Update Purpose after archive.
## Requirements

### Requirement: La fusión de columnas es permission-aware y está acotada a los grupos asociados a la entidad consultada

La fusión en runtime de columnas estáticas (generadas) y columnas dinámicas (campos personalizados activos) SHALL incluir únicamente `custom_field_definition`s cuyo `custom_field_group` está asociado (vía `custom_field_group_entity`) a la entidad efectivamente consultada. Una referencia a una `definitionId` cuyo grupo NO está asociado a la entidad consultada MUST rechazarse antes de traducirse a `where`, evitando que una petición de búsqueda/filtro cruce datos entre entidades no relacionadas.

#### Scenario: Una definición del grupo asociado se acepta

- **WHEN** una búsqueda/filtro sobre la entidad A referencia una `definitionId` cuyo grupo está asociado a A
- **THEN** la petición se acepta y se traduce al fragmento `where` sobre `customFieldValues`

#### Scenario: Una definición de un grupo no asociado se rechaza

- **WHEN** una búsqueda/filtro sobre la entidad A referencia una `definitionId` cuyo grupo solo está asociado a la entidad B
- **THEN** la petición se rechaza antes de ejecutar la consulta

### Requirement: La búsqueda general de texto incluye los campos personalizados marcados searchable

La búsqueda general (un término, `iLike`, combinado con `or`) SHALL incluir, además de las columnas estáticas `searchable`, cada `custom_field_definition` activa con `searchable: true` asociada a la entidad consultada. El acceso a esos valores respeta la herencia de permisos de la entidad padre (ningún resultado revela un valor que el usuario no podría ver leyendo la entidad). Solo los tipos `text` (vía `value_text`) y `select`/`multiselect` (vía el texto de opción resuelto) participan en la búsqueda general; `number`/`date`/`boolean` NO participan en la búsqueda general de texto (un `iLike` sobre esas columnas es un mismatch de tipo) y solo se consultan por filtro de columna — marcar `searchable: true` en ellos NO los incluye en el `or` general.

#### Scenario: Un término coincide con un valor de texto personalizado

- **WHEN** se ejecuta una búsqueda general con un término que coincide con un valor `value_text` de una definición `searchable`
- **THEN** la fila padre aparece en los resultados de la búsqueda general

#### Scenario: Un campo no searchable no participa en la búsqueda general

- **WHEN** existe una definición con `searchable: false` cuyo valor coincidiría con el término buscado
- **THEN** esa definición no se incluye en el `or` de la búsqueda general y no provoca falsos positivos

### Requirement: La búsqueda general de un campo `select`/`multiselect` resuelve el texto a `optionId`s en cliente

Cuando el campo buscado es `type: select` (o `multiselect`), la búsqueda general SHALL casar por el `search_text` de las opciones **resolviendo el término a `optionId`s en el cliente** (sobre el catálogo de opciones ya cargado, en el locale activo) y emitiendo el predicado sobre el **id** del valor, NO por el `code` máquina ni mediante un join servidor a `option.search_text`. El `where` resultante SHALL ser `{ value_option_id: { in: [...] } }` (select) o `{ value_option_ids: { overlap: [...] } }` (multiselect), anidado bajo `customFieldValues`. Un join servidor `value → option` MUST evitarse: sería una relación cross-BC (la opción vive en `tools`, el valor en el BC consumidor), prohibida por el aislamiento de BCs (HR-BRIDGES-001), la misma razón por la que `definitionId` es soft ref.

#### Scenario: Buscar por el texto humano de una opción encuentra la fila

- **WHEN** el término de búsqueda general coincide con el `search_text` de una opción y el cliente resuelve sus `optionId`s
- **THEN** el `where` emitido es `{ customFieldValues: { and: [{ definitionId: { eq } }, { value_option_id: { in: ['<optionId>'] } }] } }` y la fila padre aparece en los resultados

#### Scenario: La búsqueda general de select no usa un join servidor a option.search_text

- **WHEN** se traduce una búsqueda general sobre un campo `select`
- **THEN** el `where` no referencia ninguna relación `value → option` (que cruzaría el límite de BC); el emparejamiento de texto ocurre en cliente y el filtro va sobre `value_option_id`

### Requirement: El filtro por columna de un campo `select` opera sobre value_option_id con eq/in

El filtro por columna (no la búsqueda general) sobre un campo personalizado `select` SHALL operar directamente sobre `value_option_id` con los operadores `eq` (una opción) o `in` (varias opciones), sin pasar por `search_text`.

#### Scenario: Filtrar por una opción concreta usa eq sobre value_option_id

- **WHEN** se filtra por columna eligiendo una única opción de un campo `select`
- **THEN** el `where` compuesto usa `{ value_option_id: { eq: '<optionId>' } }` anidado bajo la relación

#### Scenario: Filtrar por varias opciones usa in sobre value_option_id

- **WHEN** se filtra por columna eligiendo varias opciones de un campo `select`
- **THEN** el `where` compuesto usa `{ value_option_id: { in: ['<id1>', '<id2>'] } }` anidado bajo la relación

### Requirement: El filtro de un campo `multiselect` usa contains/overlap sobre value_option_ids

El filtro por columna sobre un campo personalizado `multiselect` SHALL operar sobre `value_option_ids` con `contains` (el valor debe incluir una opción concreta) u `overlap` (el valor debe intersectar con un conjunto de opciones), consistente con la semántica nativa de arrays del Query DSL.

#### Scenario: Filtrar exigiendo una opción concreta usa contains

- **WHEN** se filtra por columna exigiendo que el valor multiselect incluya una opción concreta
- **THEN** el `where` compuesto usa `{ value_option_ids: { contains: '<optionId>' } }` anidado bajo la relación

#### Scenario: Filtrar por intersección con un conjunto de opciones usa overlap

- **WHEN** se filtra por columna exigiendo que el valor multiselect intersecte con un conjunto de opciones
- **THEN** el `where` compuesto usa `{ value_option_ids: { overlap: ['<id1>', '<id2>'] } }` anidado bajo la relación

### Requirement: Ordenar por un campo personalizado no está soportado en v1

`custom-field-search` SHALL NOT soportar ordenar (`order`) por un campo personalizado en esta versión: `customFieldValues` es una relación `to-many` (una fila de valor por definición), y el `order` de nivel superior del Query DSL solo acepta dot-path sobre relaciones `to-one`. Un intento de ordenar por una columna sintética de campo personalizado MUST rechazarse con el mismo error descriptivo que ya emite el backend para cualquier intento de ordenar por una relación `to-many`.

#### Scenario: Solicitar order sobre una columna de campo personalizado se rechaza

- **WHEN** un cliente envía un `order` cuyo `field` apunta a una columna sintética de campo personalizado
- **THEN** la petición se rechaza con el error descriptivo existente para ordenar por relaciones `to-many`, sin caso especial para campos personalizados

#### Scenario: Las columnas de campo personalizado no se marcan sortable

- **WHEN** se define una columna sintética para un campo personalizado en el frontend
- **THEN** la columna no declara `sortable: true`, evitando ofrecer en UI una capacidad que el backend rechazaría

### Requirement: The generated list of a custom-field entity filters by a value end to end

For a `hasCustomFields` module, the generated paginate/get query SHALL accept a `where` that nests a predicate under the `customFieldValues` relation key: `{ customFieldValues: { and: [{ definitionId: { eq } }, { <valueColumn>: <leaf> }] } }`, where `<valueColumn>` is the one typed column the definition's `type` routes to (`valueText`, `valueOptionId`, `valueOptionIds`, ...). This relies on the existing relation-key-in-`where` translation, with no custom-field-specific backend code.

The paginated total (`count`) SHALL apply the same predicate as the returned rows, so the pagination is consistent. The frontend SHALL emit exactly this shape through the existing data-table custom-field filter resolution (`nestCustomFieldWhere`/`resolveCustomFieldFilter`), using this operator vocabulary per type: `eq`/`in` on `valueOptionId` (SELECT), `contains`/`overlap` on `valueOptionIds` (MULTISELECT), `iLike` on `valueText` (TEXT, including the general free-text search column).

#### Scenario: Filtering by a select value returns only matching parents

- **WHEN** two parent rows exist, one with option O1 and one with option O2 for the same SELECT definition, and the generated paginate is called with a `where` that nests `definitionId eq D` and `valueOptionId eq O1` under `customFieldValues`
- **THEN** only the parent with O1 is returned, and the paginated `count` is `1`

#### Scenario: Filtering by a text value returns only matching parents

- **WHEN** the generated paginate is called with a `where` that nests `definitionId eq D` and `valueText iLike '%abc%'` under `customFieldValues`
- **THEN** only parents whose value for D contains `abc` are returned

#### Scenario: The child entity filters the same way

- **WHEN** the same filter shape is applied to the generated paginate of a `hasCustomFields` child entity
- **THEN** only the children with a matching value row are returned

### Requirement: An encrypted custom field is never a search, filter or sort target

An ENCRYPTED definition SHALL NOT take part in the general search, in a column filter or in sorting, whatever its `searchable` and `filterable` flags say. The generated list SHALL create NO column for it: since no read ever returns the value, a column would always render empty, so `mergeCustomFieldColumns` SHALL omit it entirely rather than emit a non-searchable, non-filterable, non-sortable column with an empty cell. No frontend code SHALL emit a predicate on `valueEncrypted`.

On the backend, the masked-property query guard SHALL reject any reference to `valueEncrypted` in a query statement — a predicate nested under `customFieldValues` in `where`, an `order` field, or an `aggregation` field — with the same error it returns for any other masked property. A predicate on an encrypted column would otherwise be an oracle over the stored value.

#### Scenario: A searchable, filterable encrypted definition produces no column at all

- **WHEN** an ENCRYPTED definition has `searchable: true` and `filterable: true`, and a user opens the generated list
- **THEN** `mergeCustomFieldColumns` creates no column for it: it is not offered as a filter, the general search emits no predicate for it, and it is not sortable

#### Scenario: A where predicate on valueEncrypted is rejected

- **WHEN** a client calls the generated paginate with a `where` that nests `definitionId eq D` and `valueEncrypted eq '<any>'` under `customFieldValues`
- **THEN** the request is rejected with the masked-property error and no row is returned

#### Scenario: Ordering by valueEncrypted is rejected

- **WHEN** a client calls the generated get or paginate with an `order` field or an `aggregation` field whose dot-path is `customFieldValues.valueEncrypted`
- **THEN** the request is rejected with the masked-property error
