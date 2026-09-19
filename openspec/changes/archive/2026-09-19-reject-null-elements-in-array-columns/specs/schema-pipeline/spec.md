## ADDED Requirements

### Requirement: `array` type handler — un elemento `null` o `undefined` es rechazado

`ArrayTypeHandler.validate` SHALL rechazar un array que contenga al menos un elemento `null` o
`undefined`. La comprobación SHALL ser sobre los ELEMENTOS, no sobre el contenedor: un array cuyos
elementos son todos valores presentes SHALL seguir aceptándose exactamente como hoy, cualquiera que
sea su longitud, incluido el array vacío.

El rechazo SHALL ser INCONDICIONAL respecto de `options.nullable`. `TypeHandlerOptions.nullable`
describe la COLUMNA —si la propiedad entera puede valer `null`—, nunca el elemento. Una entry
`{ type: 'array', nullable: true }` SHALL seguir aceptando `null` y `undefined` como VALOR de la
propiedad (el passthrough actual, que se evalúa antes que nada) y SHALL rechazar igualmente un array
que contenga un elemento nulo. No existe hoy ninguna forma declarativa de pedir lo contrario, y el
schema emitido no transporta ninguna señal de nulabilidad por elemento.

El orden de comprobaciones dentro de `validate` SHALL ser: passthrough de `nullable` sobre el valor,
`Array.isArray`, `rules.minLength`, y por último la comprobación de elementos. Situar la
comprobación nueva DESPUÉS de `rules.minLength` SHALL preservar byte a byte el mensaje de todos los
casos que esa rama ya cubría — en particular los de `BR-PROD-EQUIPMENT-001`, que apoya el invariante
"un equipment tiene al menos un proceso" sobre `rules.minLength: 1` y su `translationKey`.

El contrato de error SHALL espejar el de la rama `rules.minLength` ya existente: un
`StructuredHandlerError` `{ message, translation }` cuando `options.rules.translationKey` es un
string no vacío, y un `Error` plano con el mismo `message` cuando no lo es. NO SHALL introducirse un
canal de error nuevo ni una clase de excepción nueva; el error viaja por el `errorSink` de
`sanitizeRecord` y surge en la única `BadRequestException` (400) de la llamada raíz, como el resto
de fallos de validación de handler.

El `message` SHALL nombrar el ÍNDICE del elemento infractor, siguiendo la misma convención de path
que el resto del pipeline usa para una relation `cardinality: 'many'` (`<campo>[<índice>]`). Nombrar
el índice es lo que distingue "el array es null" de "un elemento del array es null", que es
exactamente la distinción que el `path` del error de GraphQL ya expone y que el mensaje del handler
debe reproducir. Cuando haya más de un elemento nulo, `validate` SHALL lanzar en el PRIMERO, porque
`validate` sólo puede lanzar una vez por campo.

#### Scenario: Un elemento nulo en una columna NO nullable es rechazado

- **WHEN** se invoca `validate(['a', null, 'b'], { fieldName: 'dTenants', nullable: false })`
- **THEN** SHALL lanzar, y el mensaje SHALL nombrar el campo con su índice (`dTenants[1]`)

#### Scenario: Un elemento nulo en una columna NULLABLE es rechazado igualmente

- **WHEN** se invoca `validate(['a', null], { fieldName: 'tags', nullable: true })`
- **THEN** SHALL lanzar — `nullable` gobierna la columna, no el elemento

#### Scenario: La columna nullable sigue aceptando `null` y `undefined` como valor

- **WHEN** se invoca `validate(null, { nullable: true })` o `validate(undefined, { nullable: true })`
- **THEN** NO SHALL lanzar, exactamente como antes de este change

#### Scenario: Un elemento `undefined` se rechaza igual que un `null`

- **WHEN** se invoca `validate(['a', undefined], { fieldName: 'scopes' })`
- **THEN** SHALL lanzar nombrando `scopes[1]`

#### Scenario: Un array sin elementos nulos no cambia de comportamiento

- **WHEN** se invoca `validate(['a', 'b'])`, `validate([])`, o `validate([0, false, ''])`
- **THEN** NO SHALL lanzar — la comprobación es de PRESENCIA de valor, no de veracidad; `0`,
  `false` y `''` son elementos válidos

#### Scenario: El error es estructurado cuando el schema trae `translationKey`

- **WHEN** se invoca `validate(['a', null], { fieldName: 'processIds', rules: { translationKey: 'production-planning.error.equipmentProcessesRequired' } })`
- **THEN** el valor lanzado SHALL satisfacer `isStructuredHandlerError`
- **AND** su `translation` SHALL ser la clave que traía el schema, sin transformar

#### Scenario: El error es un `Error` plano cuando no hay `translationKey`

- **WHEN** se invoca `validate(['a', null], { fieldName: 'dTenants' })` sin `rules.translationKey`
- **THEN** el valor lanzado SHALL ser `instanceof Error` y NO SHALL satisfacer
  `isStructuredHandlerError` — misma degradación que ya aplica la rama `rules.minLength`

#### Scenario: `rules.minLength` conserva la prioridad sobre la comprobación de elementos

- **WHEN** se invoca `validate([], { fieldName: 'processIds', rules: { minLength: 1, translationKey: 'k' } })`
- **THEN** el mensaje SHALL ser el de `minLength`, idéntico al de antes de este change (el array
  vacío no tiene elementos que comprobar)

#### Scenario: `rules.minLength` conserva la prioridad incluso cuando el array además contiene un elemento nulo

- **WHEN** se invoca `validate([null], { fieldName: 'processIds', rules: { minLength: 2 } })`
- **THEN** el mensaje SHALL ser el de `minLength` (`processIds: expected at least 2 element(s), got
  1`), no el de la comprobación de elementos — este array VIOLA `minLength` (longitud 1 < 2) Y
  contiene un nulo a la vez, así que es el único caso que distingue de verdad el ORDEN de las dos
  comprobaciones; los demás casos de `minLength` usan un array vacío o ya conforme, donde el orden
  no cambia el resultado

#### Scenario: Un array de longitud suficiente pero con un elemento nulo llega a la comprobación nueva

- **WHEN** se invoca `validate([null], { fieldName: 'processIds', rules: { minLength: 1 } })`
- **THEN** SHALL lanzar — `minLength: 1` se satisface por longitud, así que es la comprobación de
  elementos la que rechaza; antes de este change esta llamada pasaba sin error

#### Scenario: El rechazo surge como una única `BadRequestException` a través del pipeline

- **WHEN** `sanitizeRecord` procesa un payload `{ dTenants: ['a', null] }` contra un schema que
  declara `{ name: 'dTenants', type: 'array', nullable: false }`
- **THEN** la llamada raíz SHALL lanzar `BadRequestException` con el mensaje acumulado en
  `errorSink`, junto al resto de errores del árbol, sin ninguna vía de excepción nueva

#### Scenario: La dirección de LECTURA queda intacta

- **WHEN** `formatRecordInPlace` procesa un record que ya tiene un elemento nulo dentro de una
  propiedad `type: 'array'`
- **THEN** NO SHALL lanzar ni alterar el valor — `ArrayTypeHandler` no define `format`, y este
  change no se lo añade: cierra la puerta de ENTRADA, no reescribe lo ya persistido

### Requirement: El contrato de elementos no nulos queda documentado en TYPE-HANDLERS.md

La documentación del módulo (`packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md`) SHALL
reflejar el contrato en sus dos ubicaciones: la fila `array` de la tabla "Available handlers", cuya
columna de validación hoy dice sólo "is array", y una sección propia que explique por qué la
comprobación es de elemento y no de contenedor.

La sección SHALL dejar constancia de: que `nullable` describe la COLUMNA y nunca el elemento; que el
schema emitido NO transporta el tipo del elemento, por lo que el handler valida presencia y no tipo;
que el error espeja el contrato de `rules.minLength` (estructurado con `translationKey`, plano sin
él); y que la dirección de lectura no se ve afectada, de modo que las filas ya persistidas con nulos
siguen leyéndose igual hasta que alguien las limpie por separado.

#### Scenario: Un desarrollador encuentra el contrato en la documentación del módulo

- **WHEN** un desarrollador abre `TYPE-HANDLERS.md` buscando qué valida el handler `array`
- **THEN** la fila de la tabla SHALL mencionar el rechazo de elementos nulos además de `is array`
- **AND** SHALL encontrar la sección dedicada con la distinción columna-vs-elemento y el contrato de
  error
