# frontend-query-dsl-builders Specification

## Purpose

The builder library under `frontend/src/@aurora/components/data-table/lib/` is the seam that translates TanStack table state (sort, search, filter) into the wire query the backend understands. Before this capability, that translation produced Sequelize-shaped output — `string[][]` sort arrays, dollar-wrapped relation keys (`$assoc.col$`), and bracketed `Operator.*` keys imported from the external `@aurorajs.dev/core-front` package — which is exactly the contract the F3 backend cutover (Drizzle, `QueryStatementInput`) stopped accepting. This capability ports the five builders (`build-sort-order`, `build-search-where`, `build-filter-where`, `nested-column`, `get-relation-includes`) plus `column-helpers` to emit the Aurora Query DSL instead: dot-path order objects, bare operator keys, nested-relation EXISTS filters inside `where`, and a `relations` node that shapes loaded children without filtering parents. It also establishes where the DSL's operator vocabulary and its `QueryStatement`/`where`/`order` types live on the frontend: locally in `@aurora` (a barrel-exported port, per HR-PORTS-001) rather than behind a new release of the external `@aurorajs.dev/core-front` package, so the frontend's merge window is not coupled to an external publish cycle.

## Requirements

### Requirement: Port de `buildSortOrder` al formato de orden del Aurora Query DSL

`buildSortOrder` SHALL producir el formato de orden del Aurora Query DSL — un array de objetos `[{ field, dir }]` con `dir` en `'asc' | 'desc'` — en lugar del array Sequelize `string[][]` (`[['name','ASC']]`). El `field` MUST aceptar dot-path para columnas de relación (`'role.name'`) sin partirlo en la forma-array `['assoc','col',dir]`, y el fallback de orden determinista (por `rowId`) MUST preservarse.

#### Scenario: El orden de una columna plana usa la forma objeto

- **WHEN** se ordena por una columna plana ascendente
- **THEN** `buildSortOrder` devuelve `[{ field: '<col>', dir: 'asc' }, { field: 'rowId', dir: 'asc' }]`, con el fallback determinista por `rowId` preservado

#### Scenario: El orden por columna de relación usa dot-path directo

- **WHEN** se ordena por una columna de relación (`'role.name'`)
- **THEN** el `field` conserva el dot-path (`{ field: 'role.name', dir: '<dir>' }`) sin partirse en `['role','name',dir]`

#### Scenario: Sin orden activo devuelve solo el fallback determinista

- **WHEN** el estado de orden de TanStack está vacío
- **THEN** `buildSortOrder` devuelve un único entry de fallback (`[{ field: 'rowId', dir: 'desc' }]`)

### Requirement: Port de `buildSearchWhere` y `buildFilterWhere` a claves de operador desnudas y relaciones anidadas

`buildSearchWhere` y `buildFilterWhere` SHALL emitir claves de operador **desnudas** del DSL (`iLike`, `eq`, `gt`, `lt`, `or`, `and`) en lugar de las claves en corchetes del enum `Operator` de `@aurorajs.dev/core-front` (`[iLike]`, `[or]`, `[and]`). Un filtro/búsqueda sobre una columna de relación MUST expresarse como un **objeto de relación anidado** dentro de `where` (`{ role: { name: { iLike: '%x%' } } }`, filtro EXISTS) en lugar de la clave dólar-envuelta `$assoc.col$`.

#### Scenario: La búsqueda multi-columna usa `or` desnudo

- **WHEN** `buildSearchWhere('tag', ['name'])`
- **THEN** devuelve `{ or: [{ name: { iLike: '%tag%' } }] }` con las claves `or` e `iLike` desnudas (sin corchetes)

#### Scenario: La búsqueda sobre columna de relación usa anidamiento

- **WHEN** `buildSearchWhere('iam', ['name', 'boundedContext.name'])`
- **THEN** el término de relación es `{ boundedContext: { name: { iLike: '%iam%' } } }`, no `{ '$boundedContext.name$': { ... } }`

#### Scenario: Múltiples filtros se combinan con `and` desnudo

- **WHEN** `buildFilterWhere` recibe filtros sobre columnas distintas
- **THEN** los combina con `{ and: [...] }` desnudo, y cada condición usa el operador DSL desnudo correspondiente (`eq`, `iLike`, `gt`, `lt`)

#### Scenario: Un único filtro no se envuelve en `and`

- **WHEN** `buildFilterWhere` recibe un solo filtro
- **THEN** devuelve la condición sola, sin envolverla en `{ and: [...] }`

### Requirement: Port de `getRelationIncludes` al nodo `relations` del DSL

`getRelationIncludes` (o su sucesor) SHALL producir el nodo `relations` del Aurora Query DSL (`{ role: true }`, recursivo para chains anidadas) en lugar del árbol `include` Sequelize (`[{ association, include }]`). El nodo MUST dar forma a los hijos cargados **sin** filtrar los padres, respetando la separación de F1 entre dar-forma-a-hijos (`relations`) y filtrar-padres-por-hijo (clave anidada en `where`), y MUST leer el campo `relation` declarado en la columna (no escanear ids).

#### Scenario: Una relación de un nivel produce un nodo `relations`

- **WHEN** una columna declara `relation: { association: 'role' }`
- **THEN** el helper produce `{ role: true }` (o el nodo recursivo equivalente), no `[{ association: 'role' }]`

#### Scenario: Chains anidadas se preservan como nodo recursivo

- **WHEN** una columna declara una chain (`account` → `user`)
- **THEN** el nodo `relations` refleja la chain de forma recursiva sin duplicar ramas compartidas

### Requirement: Vocabulario de operadores y tipos DSL locales en `@aurora`

El frontend SHALL definir el vocabulario de operadores del Aurora Query DSL y los tipos `QueryStatement`/`where`/`order` **localmente en `@aurora`** (superficie de barrel público), y NO SHALL depender de una nueva release del npm externo `@aurorajs.dev/core-front` para el contrato de query. La import de `Operator` de `@aurorajs.dev/core-front` MUST retirarse de cada fichero de construcción de query al portarlo; `@aurora` MUST NOT importar de `@app` (HR-PORTS-001).

#### Scenario: Los builders consumen el vocabulario local, no el enum externo

- **WHEN** un builder portado necesita un operador (`iLike`, `eq`, `in`, …)
- **THEN** lo toma del vocabulario DSL local de `@aurora`, y el fichero ya no importa `Operator` de `@aurorajs.dev/core-front`

#### Scenario: Los tipos DSL se exponen por el barrel de `@aurora`

- **WHEN** un consumidor (composable, componente) necesita el tipo del statement de query
- **THEN** lo importa del barrel de `@aurora`, sin deep-path y sin que `@aurora` importe de `@app`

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
