## ADDED Requirements

### Requirement: Columnas sintéticas de campo personalizado en buildSearchWhere y buildFilterWhere

`buildSearchWhere` y `buildFilterWhere` SHALL soportar columnas sintéticas de campo personalizado — fusionadas en runtime con las columnas estáticas generadas — emitiendo el fragmento `where` compuesto sobre la relación `customFieldValues` en lugar de una clave de columna plana. El fragmento MUST anidar el filtro por `definitionId` (`eq`) junto al operador de la columna de valor tipada correspondiente (`value_text`/`value_number`/`value_date`/`value_boolean`/`value_option_id`/`value_option_ids`) bajo la relación, preservando la semántica EXISTS-sobre-relación del DSL (los padres se acotan; no se filtran los hijos cargados). El comportamiento existente de los builders para columnas planas y de relación estática generada NO SHALL cambiar.

#### Scenario: La búsqueda general sobre una columna sintética anida definitionId y el operador de valor

- **WHEN** `buildSearchWhere` incluye una columna sintética de campo personalizado de tipo texto
- **THEN** el término del `or` es `{ customFieldValues: { and: [{ definitionId: { eq: '<definitionId>' } }, { value_text: { iLike: '%term%' } }] } }`

#### Scenario: El filtro por columna de un campo select anida definitionId y value_option_id

- **WHEN** `buildFilterWhere` filtra por una columna sintética de campo personalizado `select` con un operador `eq`
- **THEN** emite `{ customFieldValues: { and: [{ definitionId: { eq: '<definitionId>' } }, { value_option_id: { eq: '<optionId>' } }] } }`

#### Scenario: La búsqueda general de un select emite el filtro sobre value_option_id (ids resueltos en cliente)

- **WHEN** `buildSearchWhere` incluye una columna sintética `select`/`multiselect` y el cliente ya resolvió el término a `optionId`s
- **THEN** el término del `or` es `{ customFieldValues: { and: [{ definitionId: { eq: '<definitionId>' } }, { value_option_id: { in: ['<optionId>'] } }] } }` (o `value_option_ids` con `overlap` para multiselect), sin ninguna relación `value → option`

#### Scenario: Las columnas planas y de relación estática no cambian su salida

- **WHEN** `buildSearchWhere` o `buildFilterWhere` se invocan sin ninguna columna sintética de campo personalizado
- **THEN** la salida es idéntica a la existente antes de esta capacidad (claves de operador desnudas, anidamiento de relación estática sin cambios)
