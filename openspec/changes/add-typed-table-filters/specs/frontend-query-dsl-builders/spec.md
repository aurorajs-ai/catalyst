## MODIFIED Requirements

### Requirement: Port de `buildSearchWhere` y `buildFilterWhere` a claves de operador desnudas y relaciones anidadas

`buildSearchWhere` y `buildFilterWhere` SHALL emitir claves de operador **desnudas** del DSL (`iLike`, `eq`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `overlap`, `contains`, `or`, `and`) en lugar de las claves en corchetes del enum `Operator` de `@aurorajs.dev/core-front` (`[iLike]`, `[or]`, `[and]`). `buildFilterWhere` SHALL recibir el **árbol de filtro** (grupos `and`/`or` y hojas tipadas) en lugar de una lista plana de filtros. Un filtro/búsqueda sobre una columna de relación con texto MUST expresarse como un **objeto de relación anidado** dentro de `where` (`{ role: { name: { iLike: '%x%' } } }`, filtro EXISTS) en lugar de la clave dólar-envuelta `$assoc.col$`.

#### Scenario: La búsqueda multi-columna usa `or` desnudo

- **WHEN** `buildSearchWhere('tag', ['name'])`
- **THEN** devuelve `{ or: [{ name: { iLike: '%tag%' } }] }` con las claves `or` e `iLike` desnudas (sin corchetes)

#### Scenario: La búsqueda sobre columna de relación usa anidamiento

- **WHEN** `buildSearchWhere('iam', ['name', 'boundedContext.name'])`
- **THEN** el término de relación es `{ boundedContext: { name: { iLike: '%iam%' } } }`, no `{ '$boundedContext.name$': { ... } }`

#### Scenario: Múltiples filtros se combinan con `and` desnudo

- **WHEN** `buildFilterWhere` recibe un grupo `and` con hojas sobre columnas distintas
- **THEN** las combina con `{ and: [...] }` desnudo, y cada condición usa el operador DSL desnudo correspondiente a su hoja

#### Scenario: Un único filtro no se envuelve en `and`

- **WHEN** `buildFilterWhere` recibe un grupo con una sola hoja
- **THEN** devuelve la condición sola, sin envolverla en `{ and: [...] }`

#### Scenario: Un grupo `or` se compila con `or` desnudo

- **WHEN** `buildFilterWhere` recibe un grupo `or` con dos hojas
- **THEN** devuelve `{ or: [...] }` con una condición por hoja

#### Scenario: Un árbol sin hojas no filtra

- **WHEN** `buildFilterWhere` recibe un grupo vacío
- **THEN** no produce ninguna condición

## ADDED Requirements

### Requirement: Las hojas tipadas se compilan a operadores del DSL

`buildFilterWhere` SHALL compilar cada hoja `{c, o, v}` según su operador: texto a `iLike` o `eq`; `equals` de número o booleano a `eq`; `between` a `gte` y `lte` inclusivos, omitiendo el límite vacío; `in`, `notIn` y `overlap` a su operador homónimo; `contains` de un array de varchar a `contains` con `[término]`. Una hoja `between` MUST seguir siendo una sola condición, de modo que en un grupo `or` signifique «dentro del rango», no «desde X o hasta Y».

#### Scenario: Rango de número con ambos límites

- **WHEN** la hoja es `{"c":"amount","o":"between","v":["10","20"]}`
- **THEN** la condición de `amount` lleva `gte` 10 y `lte` 20

#### Scenario: Rango con límite abierto

- **WHEN** la hoja es `{"c":"createdOn","o":"between","v":["2026-01-01",""]}`
- **THEN** la condición lleva solo `gte` `2026-01-01` y ningún `lte`

#### Scenario: Rango de fecha sobre el valor del día

- **WHEN** la hoja `between` es de una columna `date` con `["2026-01-01","2026-01-31"]`
- **THEN** la condición lleva `gte` y `lte` sobre esos valores `YYYY-MM-DD`

#### Scenario: Rango dentro de un grupo `or`

- **WHEN** un grupo `or` contiene un `between` y una hoja `equals`
- **THEN** el `or` tiene dos condiciones, y la del rango contiene `gte` y `lte` juntos en la misma condición

#### Scenario: Listas

- **WHEN** las hojas son `{"c":"status","o":"in","v":["a","b"]}` y `{"c":"status","o":"notIn","v":["c"]}`
- **THEN** compilan a `{ status: { in: ['a','b'] } }` y `{ status: { notIn: ['c'] } }`

#### Scenario: Arrays

- **WHEN** las hojas son `overlap` sobre una columna array de enum con `["x","y"]` y `contains` sobre una columna array de varchar con `"urgent"`
- **THEN** compilan a `overlap` con `['x','y']` y a `contains` con `['urgent']`

### Requirement: Una hoja de relación se compila a la clave foránea

Una hoja sobre una columna de filtro `relation` SHALL compilarse a la columna FK con `in` o `notIn` sobre los uuids de la hoja (`{ legalEntityId: { in: [...] } }`), sin relación anidada ni EXISTS sobre el campo de visualización.

#### Scenario: Relación con `in`

- **WHEN** la hoja es `{"c":"legalEntity.name","o":"in","v":["<id1>","<id2>"]}`
- **THEN** la condición es `{ legalEntityId: { in: ['<id1>','<id2>'] } }` y no contiene `legalEntity`

#### Scenario: Relación con `notIn`

- **WHEN** la hoja usa `notIn` con un uuid
- **THEN** la condición es `{ legalEntityId: { notIn: ['<id>'] } }`

### Requirement: Las hojas de campo personalizado se compilan sin cambios

El compilador del árbol SHALL enrutar las hojas de una columna sintética de campo personalizado por la resolución de campos personalizados existente, con su control de texto libre y sus operadores actuales, y su salida NO SHALL cambiar respecto a la anterior a esta capacidad.

#### Scenario: Hoja de campo personalizado dentro de un grupo

- **WHEN** un grupo `and` contiene una hoja de una columna estática y una hoja de un campo personalizado de texto
- **THEN** la hoja estática se compila con las reglas tipadas y la del campo personalizado produce el mismo fragmento `customFieldValues` que antes

### Requirement: Ambos puntos de compilación compilan el árbol

El `where` de un filtro SHALL compilarse desde el árbol en los dos puntos que lo construyen: el preset paginado de la tabla y los resolvers de ruta (los generados y los escritos a mano que compilan filtros). Para el mismo árbol y las mismas columnas ambos MUST producir el mismo `where`.

#### Scenario: Mismo árbol, mismo where

- **WHEN** el preset paginado y un resolver de ruta compilan el mismo árbol sobre las mismas columnas
- **THEN** los dos `where` son iguales

#### Scenario: Resolver con estado en la URL

- **WHEN** la ruta se abre con un `filter` válido con un grupo `or`
- **THEN** el resolver pide la primera página con el `where` compilado desde ese árbol
