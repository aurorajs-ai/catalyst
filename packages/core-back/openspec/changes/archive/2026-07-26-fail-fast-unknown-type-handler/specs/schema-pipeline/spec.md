## ADDED Requirements

### Requirement: Unregistered type is a fail-fast server error, independent of payload

El pipeline SHALL tratar un `field.type` sin entrada en `typeHandlers` como un error de configuración del SERVIDOR, no del cliente, tanto en `sanitizeRecord` como en `formatRecordInPlace`. Ambas funciones SHALL lanzar el mismo tipo de excepción, `InternalServerErrorException`, con un mensaje construido por el helper compartido `buildUnregisteredTypeErrorMessage` que nombra el campo (dot-path cuando el campo está anidado dentro de una `relation`, incluyendo el índice de array para `cardinality: 'many'`), el `type` recibido, y la lista completa de types registrados (`Object.keys(typeHandlers)`).

`sanitizeRecord` NO SHALL acumular este error en `errorSink`: ese canal permanece reservado para los fallos de validación por-registro (`handler.validate()`) que sí son responsabilidad del cliente y se agregan en una única `BadRequestException` (400). El error de type no registrado es una clase de fallo distinta y se lanza de inmediato como `InternalServerErrorException` (500), sin pasar por `errorSink`.

El guard SHALL ser independiente de cualquier payload o record concreto: una función auxiliar (`assertSchemaCoverage`) SHALL recorrer la declaración COMPLETA del schema (incluyendo, recursivamente, el `target()` de cada entry `relation`) antes de que el loop dependiente del payload/record se ejecute, de modo que un campo cuyo `type` ha derivado (drift) sea detectado incluso si el payload/record en cuestión no lo incluye. Este recorrido SHALL memoizarse por referencia del array de schema, de modo que el recorrido completo ocurra una sola vez por schema distinto, no una vez por request.

Las entries de tipo `'relation'` SHALL quedar exentas de este requirement: tanto `sanitizeRecord`/`formatRecordInPlace` como `assertSchemaCoverage` resuelven `isFieldSchemaRelation(field)` y recursan (o continúan) ANTES de llegar al lookup `typeHandlers[field.type]`, así que un `type: 'relation'` nunca dispara el fail-fast.

#### Scenario: Unregistered type raises InternalServerErrorException, not BadRequestException

- **WHEN** `sanitizeRecord` o `formatRecord` procesan un schema que declara un campo con `type: 'encrypted'` (o cualquier otro type ausente de `typeHandlers`)
- **THEN** la llamada lanza una `InternalServerErrorException` (NO una `BadRequestException`) cuyo mensaje contiene el nombre del campo, el `type` recibido, y la lista de types registrados

#### Scenario: The guard fires even when the drifted field is absent from the payload/record

- **WHEN** un schema declara `{ name: 'name', type: 'varchar' }, { name: 'secretValue', type: 'encrypted' }` y se invoca `sanitizeRecord` (o `formatRecord`) con un payload/record que sólo incluye `name` (SIN `secretValue`)
- **THEN** la llamada lanza igualmente la `InternalServerErrorException` — el guard no depende de que el campo derivado esté presente en los datos concretos de la llamada

#### Scenario: Nested unregistered type carries the field's dot-path, including array index

- **WHEN** un campo con un `type` no registrado está anidado dentro de una entry `relation` con `cardinality: 'many'` (p. ej. `roles[1].weird`)
- **THEN** el mensaje de la `InternalServerErrorException` usa el dot-path con el índice correspondiente como nombre de campo

#### Scenario: Relation entries are exempt from the unregistered-type guard

- **WHEN** un `FieldSchema` contiene una entry `{ name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema }`
- **THEN** ni `sanitizeRecord`, ni `formatRecordInPlace`, ni `assertSchemaCoverage` buscan `typeHandlers['relation']`, y por lo tanto ninguna lanza el error de este requirement para esa entry — la recursión sobre `childSchema` procede normalmente

### Requirement: `float` and `blob` type handlers — complete public vocabulary coverage

El registro `typeHandlers` SHALL exponer una entrada `float` (`FloatTypeHandler`) y cuatro entradas — `blob`, `blob.tiny`, `blob.medium`, `blob.long` — que comparten UNA misma instancia (`BlobTypeHandler`), de modo que el vocabulario público de `type` declarable en `*.aurora.yaml` (aurora-2.0.json) tenga cobertura completa antes de que el fail-fast de tipo no registrado entre en vigor. Sin estos handlers, el guard de tipo-no-registrado convertiría cualquier schema legal que use uno de estos cinco types en un error, pese a ser vocabulario público válido.

`FloatTypeHandler.validate` SHALL espejar `DecimalTypeHandler.validate` SIN la comprobación de precisión/escala (`options.decimals`): sólo valida que el valor sea un `number` no-NaN, con passthrough cuando `nullable` y el valor es `null`/`undefined`. NO SHALL definir `sanitize` ni `format`, igual que `decimal`/`int`/`bigint`.

`BlobTypeHandler.validate` SHALL aceptar `string` o `Buffer`, con el mismo passthrough para `nullable`. NO SHALL definir `sanitize` ni `format`: es un pass-through deliberado — el valor persiste y se lee de vuelta byte-a-byte, a diferencia de `varchar` (trim) o `password` (hash). Las cuatro claves de registro comparten la misma instancia porque la única diferencia entre las variantes es el ancho de columna Postgres que el generador emite (una decisión de DDL/codegen), no el contrato en runtime de este pipeline.

`manyToMany` y `relationship` (ambos valores válidos del enum `type` de aurora-2.0.json) SHALL permanecer AUSENTES de `typeHandlers`: `aurora-catalyst-cli` nunca los emite como `type` literal de una entry de `FieldSchema` — ambos se resuelven en tiempo de generación a una entry `{ type: 'relation', cardinality, target }`, interceptada por `isFieldSchemaRelation` antes de que el registro sea consultado.

#### Scenario: Float validates a numeric value and persists/reads it verbatim

- **WHEN** `sanitizeRecord`/`formatRecord` procesan un campo `{ name: 'ratio', type: 'float' }` con un valor numérico
- **THEN** ninguna de las dos funciones lanza, y el valor resultante es idéntico al de entrada (no hay transformación de sanitize ni de format)

#### Scenario: Each blob size variant validates and persists/reads its value verbatim

- **WHEN** `sanitizeRecord`/`formatRecord` procesan un campo cuyo `type` es `'blob'`, `'blob.tiny'`, `'blob.medium'`, o `'blob.long'`, con un valor `string`
- **THEN** ninguna de las dos funciones lanza, y el valor resultante es idéntico al de entrada

#### Scenario: manyToMany and relationship never reach the registry

- **WHEN** el generador de `aurora-catalyst-cli` emite el `FieldSchema` de un aggregate con una propiedad `relationship` (incluyendo una `relationship.type: 'many-to-many'`)
- **THEN** la entry resultante tiene `type: 'relation'`, nunca `type: 'manyToMany'` ni `type: 'relationship'` — por lo tanto el pipeline nunca consulta `typeHandlers['manyToMany']` ni `typeHandlers['relationship']`

## MODIFIED Requirements

### Requirement: Recursive format pipeline

`formatRecord` SHALL iterar las entries del schema y, para cada entry de tipo `'relation'` cuya key exista en el record y no sea `null`/`undefined`, recursar aplicando el schema target. Para `cardinality: 'one'` SHALL recursar una vez sobre el objeto; para `cardinality: 'many'` SHALL recursar por cada elemento del array reemplazando in-place.

La serialización `JSON.parse(JSON.stringify(record))` SHALL ejecutarse una sola vez en la llamada raíz; las recursiones SHALL operar sobre sub-árboles del clon ya plano sin re-clonar.

El parámetro `timezone` SHALL propagarse idéntico a todas las llamadas recursivas.

`formatRecordInPlace` SHALL aceptar un parámetro adicional `pathPrefix: string` (default `''`), análogo al de `sanitizeRecord`: `''` en la llamada raíz, el dot-path del padre para una relation `cardinality: 'one'`, y `${fieldPath}[${index}]` para cada elemento de una relation `cardinality: 'many'`. Este `pathPrefix` SHALL usarse como `options.fieldName` al invocar `handler.format()` para cada entry scalar, de modo que un handler que necesite reportar el campo (o cualquier consumidor que inspeccione `options.fieldName`) reciba el path completo, no sólo el nombre local del campo.

Para cada entry scalar, el guard sobre `typeHandlers[field.type]` SHALL distinguir dos casos: si el handler está completamente ausente, el pipeline ya lanzó el error fail-fast en `assertSchemaCoverage` antes de llegar a este punto (ver requirement "Unregistered type is a fail-fast server error, independent of payload") — el chequeo dentro del loop es una guarda de estrechamiento de tipos defensiva, no alcanzable en la práctica; si el handler existe pero no define método `format` (p. ej. un handler de solo-escritura/validación), el pipeline SHALL seguir saltando ese campo sin lanzar — esta es una forma legítima del handler, no drift de tipo.

#### Scenario: One-to-one relation formats nested password as undefined

- **WHEN** un record `{ id: '...', user: { id: '...', password: '$2b$10$...' } }` se pasa a `formatRecord(record, schema)` con schema que declara `{ name: 'user', type: 'relation', cardinality: 'one', target: () => IamUserFieldSchema }` y `IamUserFieldSchema` contiene `{ name: 'password', type: 'password' }`
- **THEN** el resultado es `{ id: '...', user: { id: '...', password: undefined } }` porque `PasswordTypeHandler.format()` aplica al sub-objeto

#### Scenario: One-to-many relation formats each element

- **WHEN** un record `{ roles: [{ id: '...', createdAt: '2026-01-01T00:00:00Z' }, ...] }` se pasa con schema que declara `{ name: 'roles', type: 'relation', cardinality: 'many', target: () => IamRoleFieldSchema }` y timezone `'America/Mexico_City'`
- **THEN** cada `roles[i].createdAt` recibe la conversión de `TimestampTypeHandler.format` con la timezone dada

#### Scenario: Nested relation chain A→B→C

- **WHEN** un record tiene `account.user.tenant` (tres niveles) y cada schema declara la relation al siguiente
- **THEN** los tres niveles son formateados (cada timestamp recibe timezone, cada password se enmascara, etc.)

#### Scenario: Relation key absent from record is a no-op

- **WHEN** un record no incluye la key de una relation declarada en el schema
- **THEN** el pipeline no recursa, no falla, y la key simplemente no aparece en el resultado

#### Scenario: Relation key is null is a no-op

- **WHEN** un record tiene `{ user: null }` y el schema declara `user` como `relation cardinality: 'one'`
- **THEN** el pipeline no recursa y el resultado mantiene `user: null`

#### Scenario: Schema without relation entries behaves identically to previous pipeline

- **WHEN** un `FieldSchema` contiene sólo entries scalar con types registrados
- **THEN** `formatRecord` produce el mismo output byte-a-byte que antes del change

#### Scenario: Handler without a format method is skipped, not treated as unregistered

- **WHEN** un campo scalar declara un `type` que SÍ tiene entrada en `typeHandlers` pero cuyo handler no define método `format` (p. ej. `varchar`)
- **THEN** `formatRecordInPlace` deja el valor del campo sin modificar y NO lanza el error fail-fast — sólo un handler completamente ausente dispara ese error

#### Scenario: options.fieldName carries the full dot-path, including array index, for a registered handler

- **WHEN** un record `{ roles: [{ ts: 'a' }, { ts: 'b' }] }` se formatea con schema que declara `roles` como `relation cardinality: 'many'` cuyo target contiene `{ name: 'ts', type: <un type registrado con `format`> }`
- **THEN** cada invocación de `handler.format(value, options)` recibe `options.fieldName` igual a `'roles[0].ts'` y `'roles[1].ts'` respectivamente, no simplemente `'ts'`
