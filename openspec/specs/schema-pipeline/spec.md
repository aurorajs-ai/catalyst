# schema-pipeline Specification

## Purpose
TBD - created by archiving change recursive-schema-pipeline. Update Purpose after archive.

## Requirements

### Requirement: FieldSchema with discriminated scalar and relation variants

El pipeline SHALL exponer `FieldSchema` como unión discriminada de dos variantes: `FieldSchemaScalar` (entries procesados por un type handler del registro `typeHandlers`) y `FieldSchemaRelation` (entries que disparan recursión sobre un schema target). El discriminante SHALL ser el campo `type`: cualquier valor distinto de `'relation'` corresponde a scalar; `'relation'` corresponde a relation.

`FieldSchemaScalar` mantiene los campos actuales (`name`, `type`, `nullable?`, `maxLength?`, `enumOptions?`, `decimals?`, `rules?`) sin cambios, y añade dos campos opcionales: `readOnly?: boolean` y `createOnly?: boolean`. `FieldSchemaRelation` añade los campos `cardinality: 'one' | 'many'` y `target: () => FieldSchema[]`.

Los dos campos SHALL ser OPCIONALES y su ausencia SHALL significar exactamente el comportamiento actual, de modo que todo schema ya emitido siga siendo válido sin cambio alguno (aditivo y retrocompatible). Sólo `FieldSchemaScalar` los declara: una entry `relation` no los lleva, porque la pertenencia a una relación se gobierna por su entry hermana de escritura y sus `rules`. Los campos son DECLARATIVOS —describen qué puede escribir un cliente y cuándo— y su único consumidor de runtime SHALL ser la dirección de ESCRITURA (`sanitizeRecord`), nunca la de lectura.

Declarar `readOnly` y `createOnly` a la vez sobre la misma entry es una contradicción de contrato; el generador la rechaza en tiempo de carga y el runtime SHALL, si aun así la recibe, aplicar el rechazo más restrictivo (`readOnly`) y emitir un aviso, nunca escribir el valor.

`target` SHALL ser un thunk (función que retorna el schema), no una referencia directa, para permitir schemas bidireccionales sin ciclos de import a nivel de módulo.

#### Scenario: Scalar entry matches an existing handler

- **WHEN** un `FieldSchema` contiene `{ name: 'email', type: 'varchar', maxLength: 128, nullable: true }`
- **THEN** el pipeline lo trata como entry scalar y lo procesa mediante `typeHandlers['varchar']`

#### Scenario: Relation entry does not hit the handler registry

- **WHEN** un `FieldSchema` contiene `{ name: 'user', type: 'relation', cardinality: 'one', target: () => IamUserFieldSchema }`
- **THEN** el pipeline NO busca `typeHandlers['relation']`; dispara recursión con el schema retornado por `target()`

#### Scenario: Thunk resolves bidirectional schemas

- **WHEN** `IamAccountFieldSchema` declara `relation` a `IamUserFieldSchema` y `IamUserFieldSchema` declara `relation` a `IamAccountFieldSchema` usando thunks
- **THEN** ambos módulos se importan sin ciclo; los thunks se resuelven en runtime cuando la recursión efectivamente los invoca

#### Scenario: Scalar entry declares the optional readOnly flag

- **WHEN** un `FieldSchema` contiene `{ name: 'status', type: 'enum', nullable: false, enumOptions: ['PENDING', 'DONE'], readOnly: true }`
- **THEN** la entry SHALL type-check como `FieldSchemaScalar` sin cast ni ensanchamiento

#### Scenario: Scalar entry declares the optional createOnly flag

- **WHEN** un `FieldSchema` contiene `{ name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true }`
- **THEN** la entry SHALL type-check como `FieldSchemaScalar` sin cast ni ensanchamiento

#### Scenario: A schema without the flag keeps its current behavior

- **WHEN** un `FieldSchema` ya existente no declara `readOnly` ni `createOnly` en ninguna entry
- **THEN** el pipeline SHALL comportarse exactamente igual que antes de introducir los campos, tanto en lectura como en escritura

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

- **WHEN** un `FieldSchema` contiene sólo entries scalar
- **THEN** `formatRecord` produce el mismo output byte-a-byte que antes del change

#### Scenario: Handler without a format method is skipped, not treated as unregistered

- **WHEN** un campo scalar declara un `type` que SÍ tiene entrada en `typeHandlers` pero cuyo handler no define método `format` (p. ej. `varchar`)
- **THEN** `formatRecordInPlace` deja el valor del campo sin modificar y NO lanza el error fail-fast — sólo un handler completamente ausente dispara ese error

#### Scenario: options.fieldName carries the full dot-path, including array index, for a registered handler

- **WHEN** un record `{ roles: [{ ts: 'a' }, { ts: 'b' }] }` se formatea con schema que declara `roles` como `relation cardinality: 'many'` cuyo target contiene `{ name: 'ts', type: <un type registrado con `format`> }`
- **THEN** cada invocación de `handler.format(value, options)` recibe `options.fieldName` igual a `'roles[0].ts'` y `'roles[1].ts'` respectivamente, no simplemente `'ts'`

### Requirement: Recursive sanitize pipeline with path-aware errors

`sanitizeRecord` SHALL aceptar parámetros opcionales adicionales `pathPrefix: string` (default `''`) y `errorSink: string[]` (default nuevo array). Para entries scalar, el campo `options.fieldName` pasado al handler SHALL ser el path completo (`pathPrefix` concatenado con `field.name` vía `.` cuando el prefix no es vacío). Para entries de tipo `'relation'`, si la key existe y no es `null`/`undefined`, el pipeline SHALL recursar con el mismo `errorSink` y un `pathPrefix` actualizado (`${fieldPath}` para one, `${fieldPath}[${i}]` para cada elemento de many).

La `BadRequestException` SHALL lanzarse sólo en la llamada raíz (`pathPrefix === ''`) al final del loop, con el acumulador completo — de modo que una sola petición reporte todos los errores del árbol en una única respuesta.

#### Scenario: Nested password validation error carries dot-path

- **WHEN** un payload `{ email: 'x@y', user: { password: 'abc' } }` se sanitiza con schema que declara `user` como `relation cardinality: 'one'` apuntando a un schema cuyo `password` tiene `rules: { minLength: 8 }`
- **THEN** la `BadRequestException` incluye el mensaje `user.password: password must be at least 8 characters`

#### Scenario: Many relation error carries array index in path

- **WHEN** un payload `{ roles: [{ name: 'admin' }, { name: '' }] }` se sanitiza con `roles` como `relation cardinality: 'many'` y el schema target valida `name` con `minLength: 1`
- **THEN** el mensaje de error incluye `roles[1].name: ...`

#### Scenario: Multiple nested errors surface together

- **WHEN** un payload tiene errores en dos niveles distintos (p. ej. `email` inválido en root y `user.password` inválido en nested)
- **THEN** la `BadRequestException` lanzada en la raíz incluye AMBOS mensajes en el array de errores

#### Scenario: Nested sanitization mutates payload in-place at deep levels

- **WHEN** un payload `{ username: '  Alice  ', user: { name: '  Bob  ' } }` pasa por sanitize con schemas que aplican trim varchar en ambos niveles
- **THEN** el resultado es `{ username: 'Alice', user: { name: 'Bob' } }`

#### Scenario: Nested password hashed by sanitize

- **WHEN** un payload `{ user: { password: 'raw-password' } }` se sanitiza con schema que declara `user` como relation y el target declara `password` de tipo `password`
- **THEN** el payload post-sanitize contiene `user.password` con el hash bcrypt — una relación anidada nunca persiste una contraseña en claro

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

### Requirement: Timezone propagation through nested recursion

`formatRecord` SHALL propagar el argumento `timezone` sin modificación a todas las llamadas recursivas; `sanitizeRecord` SHALL hacer lo mismo al llamar a handlers en niveles anidados (p. ej. `DateTimeTypeHandler.sanitize` que normaliza a UTC ISO).

#### Scenario: Nested timestamp receives same timezone on format

- **WHEN** un record `{ createdAt: '...', user: { createdAt: '...' } }` se formatea con `timezone: 'America/Mexico_City'`
- **THEN** ambos `createdAt` reciben la misma conversión aplicada por `TimestampTypeHandler.format`

### Requirement: Cardinality-aware recursion without runtime heuristics

El pipeline SHALL decidir cómo recursar exclusivamente con el campo `cardinality` declarado en la entry, NO mediante inspección runtime del valor (como `Array.isArray`). Una relation declarada `cardinality: 'one'` cuyo valor en el record es inesperadamente un array es un bug del emisor del schema, no algo que el pipeline deba tolerar.

#### Scenario: Cardinality one with array value is not silently handled

- **WHEN** un record tiene `{ user: [{ ... }] }` y el schema declara `user` como `relation cardinality: 'one'`
- **THEN** el pipeline recursa tratando el array como si fuera un objeto (posible error runtime del handler al encontrar un array donde esperaba campos escalares); el pipeline NO silencia el problema "autodetectando" many

### Requirement: Pivot columns are out of scope for recursion

En relaciones `cardinality: 'many'` que corresponden a many-to-many, el pipeline SHALL recursar únicamente sobre los aggregates target (p. ej. cada `IamRole` en `account.roles`). Cualquier sub-estructura expuesta por el ORM con columnas específicas del pivot (p. ej. `account.roles[i].IamRoleAccount.assignedAt`) NO SHALL ser procesada por la recursión de este pipeline. Validar pivots queda como responsabilidad separada (query directa al módulo pivot con su propio `@Format`).

#### Scenario: Pivot inline metadata is not recursed

- **WHEN** un record tiene `{ roles: [{ id: '...', name: '...', IamRoleAccount: { assignedAt: '...' } }] }` y el schema declara `roles` como `relation cardinality: 'many'` apuntando a `IamRoleFieldSchema`
- **THEN** el pipeline formatea `roles[i].id` y `roles[i].name` según `IamRoleFieldSchema`, pero NO toca `roles[i].IamRoleAccount.*`

### Requirement: The write decorators accept only the object form, with a mandatory operation

`@Sanitize` and `@ApplySchema` SHALL accept ONE parameter shape: an options object. The array shape
`@ApplySchema(schema)` / `@Sanitize(schema)` SHALL NOT be accepted, and the union type that admitted
it SHALL be removed from the package's public surface. A call written in the array shape SHALL fail
to COMPILE — not warn, not default, not run.

Those options SHALL declare `operation` as a REQUIRED property whose value is one of the declared
write operations (`'create'` or `'update'`). A call that omits `operation` SHALL fail to COMPILE.
`operation` SHALL be propagated to the sanitize pipeline unchanged and SHALL be forwarded through
the relation recursion at every level.

`payloadIndex` SHALL remain OPTIONAL with a default of `0`. It describes WHERE the payload sits in
the argument list, which is positional plumbing the call site can always read off its own signature;
`operation` describes WHAT the handler does, which nothing else in the call site reveals. The two
options are deliberately not symmetric.

`@Format` SHALL be unchanged and SHALL keep accepting a bare `FieldSchema[]`: the read direction
knows no operations, so there is no implicit semantics for a mandatory option to make explicit.

`@ApplySchema` SHALL keep composing the sanitize and format directions from a single declaration, so
one decorator still governs both.

Requiring the option removes an entire class of defect rather than an instance of it. The array
shape left `operation` undefined, and the pipeline resolved undefined to `'create'`; an update or
upsert handler could therefore be declared as a create with nothing in the source saying so, and the
`createOnly` rejection silently stopped firing. Nothing now has to be declared correctly for the
guard to work: a handler that does not say what it does does not build.

Making the option required is a BREAKING change to the published surface of the package, and it is
deliberately breaking at COMPILE time rather than at runtime: a silent behavioural default is
exactly the failure mode being removed, so replacing it with a different silent default would leave
the defect in place.

#### Scenario: The array form does not compile

- **WHEN** a call site is written as `@ApplySchema(SomeFieldSchema)` or `@Sanitize(SomeFieldSchema)`
- **THEN** it SHALL be a compile error, because the parameter admits only the options object

#### Scenario: Omitting the operation does not compile

- **WHEN** a call site is written as `@ApplySchema({ schema: SomeFieldSchema })`, with or without
  `payloadIndex`
- **THEN** it SHALL be a compile error naming the missing `operation` property

#### Scenario: The declared operation reaches the pipeline

- **WHEN** a handler uses `@ApplySchema({ schema, operation: 'update' })` over a payload carrying a
  `createOnly` key
- **THEN** the call SHALL be rejected with a `BadRequestException` naming that key

#### Scenario: The declared operation reaches the relation recursion

- **WHEN** a handler uses `@ApplySchema({ schema, operation: 'update' })` over a payload whose nested
  relation value carries a key declared `createOnly: true` in the TARGET schema
- **THEN** the call SHALL be rejected with a `BadRequestException` naming that nested key with its
  dot-path

#### Scenario: The object form composes sanitize and format as one declaration

- **WHEN** a handler uses `@ApplySchema({ schema, operation: 'create' })` over a payload carrying a
  nested relation
- **THEN** the decorator SHALL sanitize the whole payload (root plus nested) before the method and
  format the whole response (root plus nested) after it

#### Scenario: payloadIndex stays optional

- **WHEN** a call site is written as `@ApplySchema({ schema, operation: 'create' })` for a handler
  whose payload is the first argument
- **THEN** it SHALL compile and SHALL behave as `payloadIndex: 0`

#### Scenario: A non-zero payloadIndex still works alongside the mandatory operation

- **WHEN** a call site is written as `@Sanitize({ schema, payloadIndex: 1, operation: 'create' })` for
  a handler whose payload is the second argument
- **THEN** the pipeline SHALL sanitize the argument at index 1 and SHALL leave the argument at index 0
  untouched

#### Scenario: @Format keeps its array parameter

- **WHEN** a read handler is written as `@Format(SomeFieldSchema)`
- **THEN** it SHALL compile unchanged, and no operation SHALL be accepted or required on it

#### Scenario: An existing handler using @Format recurses automatically when the schema gains relation entries

- **WHEN** an existing handler uses `@Format(IamAccountFieldSchema)` and that schema is updated to
  include `relation` entries emitted by the generator
- **THEN** the handler SHALL require no code change, and the recursion SHALL apply automatically to
  any record that arrives with the relation keys loaded

### Requirement: Backward compatibility for schemas without relation entries

Un `FieldSchema` compuesto exclusivamente por entries scalar SHALL producir output byte-a-byte idéntico al producido por el pipeline previo al change. Ningún consumer existente que no actualice sus schemas SHALL observar diferencias de comportamiento.

#### Scenario: Existing project without regenerating schemas sees no change

- **WHEN** un proyecto consume `@aurorajs.dev/core-back` con el change aplicado pero sus `*.field-schema.ts` aún son los previos (sin entries `relation`)
- **THEN** todos los handlers siguen ejecutándose idénticos; ninguna respuesta cambia; ninguna validación cambia

#### Scenario: Serialization of FieldSchema JSON shape stays compatible

- **WHEN** un consumer serializa un `FieldSchema` legacy (sólo entries scalar) a JSON para debugging o logging
- **THEN** la forma serializada no contiene campos nuevos inesperados

### Requirement: Documentation updated in TYPE-HANDLERS.md

La documentación del módulo (`src/modules/type-handlers/TYPE-HANDLERS.md`) SHALL incluir una
sección "Nested schemas via relation entries" que describa: la forma canónica de la entry, por qué
`target` es un thunk, la semántica de path en errores, cómo se combina con los decoradores, y qué
queda fuera de scope (columnas del pivot).

La sección SHALL declarar explícitamente que la firma de `@Sanitize` y `@ApplySchema` SÍ cambió —
ambos exigen ahora la forma de objeto con `operation` obligatorio, y la forma de array deja de
compilar. Lo que permanece SIN cambios es la RECURSIÓN en sí: es transparente al call site sea cual
sea la forma del decorador que la activa, y el mismo `operation` declarado gobierna todo el árbol
recursivo, incluida una relación anidada cuyo propio schema declare `createOnly` que el schema padre
no declara.

#### Scenario: Onboarding developer finds the recursion contract in docs

- **WHEN** un desarrollador abre `TYPE-HANDLERS.md` buscando cómo validar datos anidados
- **THEN** encuentra la sección dedicada con ejemplo de entry `relation`, advertencia explícita sobre
  pivot, y la declaración de que la firma de los decoradores de escritura sí cambió mientras la
  recursión permanece transparente al call site

### Requirement: `float` and `blob` type handlers — complete public vocabulary coverage

El registro `typeHandlers` SHALL exponer una entrada `float` (`FloatTypeHandler`) y cuatro entradas — `blob`, `blob.tiny`, `blob.medium`, `blob.long` — que comparten UNA misma instancia (`BlobTypeHandler`), de modo que el vocabulario público de `type` declarable en `*.module.yaml` (aurora-2.0.json) tenga cobertura completa antes de que el fail-fast de tipo no registrado entre en vigor. Sin estos handlers, el guard de tipo-no-registrado convertiría cualquier schema legal que use uno de estos cinco types en un error, pese a ser vocabulario público válido.

`FloatTypeHandler.validate` SHALL espejar `DecimalTypeHandler.validate` SIN la comprobación de precisión/escala (`options.decimals`): sólo valida que el valor sea un `number` no-NaN, con passthrough cuando `nullable` y el valor es `null`/`undefined`. NO SHALL definir `sanitize` ni `format`, igual que `int`/`bigint`. `decimal` no entra en esa lista: define `format` (ver el requirement del handler `decimal`).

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

### Requirement: `secret` type handler — masked-on-read, verbatim-persisted scalar

El registro `typeHandlers` SHALL exponer una entrada `secret` (`SecretTypeHandler`) para campos que
deben persistirse de forma bidireccional (legibles server-side, p. ej. para HMAC de TOTP RFC 6238)
pero NUNCA devolverse en una respuesta de lectura.

`SecretTypeHandler.validate` SHALL ser un espejo byte-a-byte de `VarcharTypeHandler.validate`:
passthrough cuando `nullable` y el valor es `null`/`undefined`, `typeof value !== 'string'` lanza
error, `maxLength` excedido lanza error, y un `rules.minLength` OPCIONAL (sin piso implícito — a
diferencia de `PasswordTypeHandler`, que impone `minLength ?? 8`).

`SecretTypeHandler` SHALL NO definir método `sanitize`. La ausencia del método ES el contrato: el
valor se persiste exactamente como se escribió, sin transformación (a diferencia de
`PasswordTypeHandler.sanitize`, que aplica un hash bcrypt de una sola vía).

`SecretTypeHandler.format()` SHALL retornar `undefined` incondicionalmente, para cualquier input
(string, `null`, `undefined`), idéntico a `PasswordTypeHandler.format`.

#### Scenario: Secret validate mirrors varchar (no implicit minLength floor)

- **WHEN** `SecretTypeHandler.validate('ab')` se invoca sin `rules.minLength`
- **THEN** no lanza error (a diferencia de `PasswordTypeHandler.validate`, que impondría un mínimo de 8 caracteres)

#### Scenario: Secret validate enforces maxLength like varchar

- **WHEN** `SecretTypeHandler.validate(value, { maxLength: 255 })` se invoca con un `value` de más de 255 caracteres
- **THEN** lanza un error mencionando `max length is 255`

#### Scenario: sanitizeRecord persists a secret verbatim while a password in the same payload is transformed

- **WHEN** `sanitizeRecord` procesa un payload `{ twoFactorAuthenticationSecret: 'JBSWY3DPEHPK3PXP', password: 'super-secret' }` contra un schema que declara ambos campos
- **THEN** el resultado tiene `twoFactorAuthenticationSecret` byte-idéntico al valor de entrada
- **AND** `password` NO es igual al valor de entrada (fue hasheado)

#### Scenario: formatRecord masks a secret field, mirroring password

- **WHEN** `formatRecord` procesa un record `{ id: 'u1', twoFactorAuthenticationSecret: 'JBSWY3DPEHPK3PXP' }` contra un schema con `{ name: 'twoFactorAuthenticationSecret', type: 'secret' }`
- **THEN** el resultado tiene `twoFactorAuthenticationSecret: undefined` y `id` sin cambios

#### Scenario: Nested secret is masked through relation recursion

- **WHEN** `formatRecord` procesa `{ id: 'a1', user: { id: 'u1', rememberToken: 'RAW-TOKEN-VALUE' } }` contra un schema donde `user` es una entry `relation cardinality: 'one'` cuyo target declara `{ name: 'rememberToken', type: 'secret' }`
- **THEN** el resultado anidado tiene `rememberToken: undefined`, aplicando la misma recursión ya usada para enmascarar `password` anidados

### Requirement: Una entry `readOnly` presente en el payload de escritura es rechazada

`sanitizeRecord` SHALL rechazar la escritura cuando una entry scalar declara el flag y su `name` está PRESENTE en el payload, según la OPERACIÓN declarada:

- una entry cuyo `readOnly` es `true` SHALL rechazarse en CUALQUIER operación, create incluida;
- una entry que declara `createOnly: true` SHALL rechazarse SÓLO cuando la operación declarada es `'update'`, y SHALL aceptarse y escribirse cuando es `'create'`;
- en ausencia de operación declarada, la operación SHALL ser `'create'`, que es exactamente el comportamiento previo a este contrato.

En un caso de rechazo SHALL acumular un error en el mismo `errorSink` que ya usan los type handlers y SHALL SALTAR `handler.validate` y `handler.sanitize` de esa entry. El error SHALL viajar por el canal existente y surgir en la única `BadRequestException` (400) que el pipeline ya lanza en la llamada raíz (`pathPrefix === ''`), con la forma establecida `{"message":["<field>: <reason>"], …}`.

El mensaje SHALL construirse con un helper compartido declarado en el mismo módulo que `buildUnregisteredTypeErrorMessage` (`shared/type-handler.types.ts`), para que el wording de los errores propios del pipeline no derive entre call sites, y SHALL respetar la forma `${fieldName}: <reason>` con el mismo dot-path que el resto del pipeline (incluyendo el índice de array para `cardinality: 'many'`). El motivo del rechazo SHALL distinguir los dos casos: el campo no es escribible en absoluto, o no es modificable después de crearlo.

Rechazar y NO descartar en silencio es normativo. GraphQL ya rechaza el campo (no existe en el input type generado, así que es un error de validación de unknown field); descartarlo en silencio en REST dejaría REST permisivo y GraphQL estricto — la incoherencia exacta que este contrato elimina. La clase de error es del CLIENTE, así que va por `errorSink` (400) y NO por la vía `InternalServerErrorException` (500) reservada a la deriva de configuración del servidor (`assertSchemaCoverage`).

Una entry sin flags, o con el flag ausente del payload, SHALL seguir el camino actual sin cambio observable alguno.

#### Scenario: Readonly field present in the payload raises a 400

- **WHEN** `sanitizeRecord` procesa `{ name: 'x', status: 'DONE' }` con un schema cuya entry `status` declara `readOnly: true`
- **THEN** la llamada raíz SHALL lanzar `BadRequestException` con un mensaje que nombra `status`
- **AND** el valor `'DONE'` NO SHALL aparecer en ningún resultado devuelto

#### Scenario: Create-only field is rejected on an update

- **WHEN** `sanitizeRecord` procesa `{ name: 'x', code: 'C-2' }` con operación `'update'` y un schema cuya entry `code` declara `createOnly: true`
- **THEN** la llamada raíz SHALL lanzar `BadRequestException` con un mensaje que nombra `code`
- **AND** el valor `'C-2'` NO SHALL aparecer en ningún resultado devuelto

#### Scenario: Create-only field is accepted on a create

- **WHEN** `sanitizeRecord` procesa el mismo payload con operación `'create'` (o sin operación declarada)
- **THEN** SHALL devolver el payload sanitizado con `code` presente y sin error

#### Scenario: Readonly field absent from the payload changes nothing

- **WHEN** `sanitizeRecord` procesa `{ name: 'x' }` con el mismo schema (la entry `status` declara `readOnly: true`)
- **THEN** la llamada SHALL devolver el payload sanitizado sin error, exactamente como si la entry no declarase el flag

#### Scenario: The readonly branch precedes validate and sanitize

- **WHEN** el payload trae la clave rechazable con un valor que ADEMÁS violaría su type handler (p. ej. un valor fuera de `enumOptions`)
- **THEN** el error acumulado SHALL ser el del flag, no el de tipo
- **AND** `handler.validate` y `handler.sanitize` de esa entry NO SHALL ejecutarse

#### Scenario: Nested readonly field accumulates with dot-path

- **WHEN** una entry `relation` con `cardinality: 'many'` recursa sobre un target cuya entry `status` declara `readOnly: true` y el elemento `[1]` trae esa clave
- **THEN** el mensaje acumulado SHALL nombrar el campo como `<relation>[1].status`
- **AND** SHALL surgir junto al resto de errores del árbol en la única excepción de la raíz

#### Scenario: The declared operation propagates through the recursion

- **WHEN** una llamada raíz con operación `'update'` recursa sobre un target cuya entry declara `createOnly: true` y el payload anidado trae esa clave
- **THEN** el rechazo SHALL aplicarse también en el nivel anidado, con su dot-path

#### Scenario: The read direction is untouched

- **WHEN** `formatRecordInPlace` procesa un record cuyo schema declara una entry con `readOnly: true` o `createOnly: true`
- **THEN** SHALL formatear y devolver el valor exactamente igual que para la misma entry sin el flag
- **AND** NO SHALL existir ninguna rama de estos flags en `format-record.functions.ts`

#### Scenario: Mass assignment of unknown keys stays out of scope

- **WHEN** el payload trae una clave que no existe en NINGUNA entry del schema
- **THEN** `sanitizeRecord` SHALL seguir comportándose como hoy (la clave sobrevive en el clon superficial `{ ...payload }`), porque este requirement gobierna las entries DECLARADAS, no el whitelisting del payload

### Requirement: The readOnly and createOnly contracts, and the scope of the createOnly guarantee, are documented in TYPE-HANDLERS.md

The module documentation (`src/modules/type-handlers/TYPE-HANDLERS.md`) SHALL describe the
`readOnly?` and `createOnly?` fields of `FieldSchemaScalar` in a section of their own, covering: the
canonical shape of each entry; that the rejection accumulates in `errorSink` and surfaces as the
root call's single `BadRequestException` (400); that `createOnly` rejects ONLY when the declared
operation is `'update'`; that the READ direction (`formatRecordInPlace`) is not affected at all; and
that a write the server itself performs through a service does not cross the decorator and therefore
does not cross the rejection.

The section SHALL state the SCOPE of the `createOnly` guarantee. Because every write decorator now
carries an explicit operation, the guarantee covers the whole relation recursion: a frozen key is
rejected on an update through a PARENT aggregate exactly as it is on the child's own update, whether
or not the parent declares any `createOnly` property of its own. The section SHALL NOT present any
operation DEFAULT for the decorators — they have none, and a call that omits the option does not
compile. Where a default still exists (the sanitize function called DIRECTLY, outside any decorator)
the section SHALL say so explicitly and SHALL name the decorators as the supported entry point.

The section SHALL record the one limitation the scope carries: the upsert handler declares the
update operation, so a frozen key is set through a create and never through the upsert path. It
SHALL state that this is not a new restriction, because the upsert handler's payload type is the
update-by-id input, which already omits every `createOnly` property.

The section SHALL warn explicitly that decorating a SERVICE with `@ApplySchema` or `@Sanitize` would
turn every internal cascade into a `400`, and SHALL make clear that neither flag masks the value
(that is `secret` / `password`) and that neither introduces payload whitelisting.

#### Scenario: Onboarding developer finds the readOnly contract in docs

- **WHEN** a developer opens `TYPE-HANDLERS.md` looking for what `readOnly` does in a `FieldSchema`
- **THEN** they find the dedicated section with the entry shape, the error it produces, and the two
  exemptions (read direction, and a write performed through a service)

#### Scenario: Onboarding developer finds the createOnly contract in docs

- **WHEN** a developer opens `TYPE-HANDLERS.md` looking for why a create accepts a key that an update
  rejects
- **THEN** they find `createOnly` documented together with the decorator's mandatory `operation`
  option, and the statement that the guarantee covers the whole relation recursion

#### Scenario: The docs do not promise a decorator default

- **WHEN** a developer looks up what happens if a handler omits `operation`
- **THEN** the documentation SHALL say the call does not compile, and SHALL NOT present any
  decorator-level default value

#### Scenario: The upsert limitation is stated where the scope is stated

- **WHEN** a developer reads the scope statement and asks how a frozen key is ever populated
- **THEN** they find, in the same section, that the upsert handler declares the update operation, that
  a frozen key is therefore set through a create, and that the upsert input type already omitted it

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

### Requirement: `decimal` type handler — one number contract on read and on write

A `decimal` field SHALL have the same shape on read and on write: a JavaScript `number`. The
contract is bounded to 15 significant digits, the largest count an IEEE 754 double round-trips
exactly; a precision above that is rejected before generation (see `field-schema-generator`).

On read, the pipeline SHALL convert a stored decimal to a `number`: a numeric string (the shape
Postgres `numeric` reaches the application in, e.g. `"21.00"`) written as plain numeric text (optional sign, digits, optional fraction) becomes the number it denotes; a value
that is already a finite `number` is returned unchanged; `null` stays `null`. Any other value — a
string that does not denote a finite number, or a non-numeric type — SHALL fail the read loudly with
an error that names the field and the received value. The read SHALL NOT fall back to a default
value.

On write, the pipeline SHALL accept only a finite `number` (with the usual passthrough of `null` /
`undefined` for a nullable field), and SHALL reject a value whose digits exceed the declared
`decimals: [precision, scale]`: more total digits than `precision`, or more fractional digits than
`scale`. A numeric string is rejected on write.

Because both directions share one shape, a record read through the pipeline and sent back unchanged
SHALL pass write validation.

#### Scenario: A record read and re-sent unchanged saves without error

- **GIVEN** a schema with `{ name: 'percentage', type: 'decimal', nullable: false, decimals: [5, 2] }`
  and a stored row whose `percentage` reaches the application as the string `"21.00"`
- **WHEN** the row is formatted for output, and that output is sent back as an update payload
- **THEN** the formatted `percentage` is the number `21`
- **AND** the update payload passes write validation with no error

#### Scenario: A numeric string is converted on read

- **WHEN** a `decimal` field whose stored value is `"40.4167754"` is formatted for output
- **THEN** the output value is the number `40.4167754`

#### Scenario: A number and a null pass through the read unchanged

- **WHEN** a `decimal` field whose value is already the number `12.5`, or is `null`, is formatted
- **THEN** the output value is `12.5`, or `null`, respectively

#### Scenario: A non-numeric stored value fails the read loudly

- **WHEN** a `decimal` field whose value is `"abc"` (or any value that does not denote a finite
  number) is formatted for output
- **THEN** the read fails with an error naming the field and the received value
- **AND** no default value is substituted

#### Scenario: A numeric string is rejected on write

- **WHEN** a write payload carries `"21.00"` in a non-nullable `decimal` field
- **THEN** write validation rejects it with `<field>: expected number, got string`

#### Scenario: A value within precision and scale is accepted on write

- **WHEN** a write payload carries `123.45` in a `decimal` field declared `decimals: [5, 2]`
- **THEN** write validation accepts it

#### Scenario: A value beyond the declared precision is rejected on write

- **WHEN** a write payload carries `12345.6` in a `decimal` field declared `decimals: [5, 2]`
- **THEN** write validation rejects it for exceeding a precision of 5 digits

#### Scenario: A value beyond the declared scale is rejected on write

- **WHEN** a write payload carries `1.234` in a `decimal` field declared `decimals: [5, 2]`
- **THEN** write validation rejects it for exceeding a scale of 2 decimal places

#### Scenario: A nullable decimal accepts null on write

- **WHEN** a write payload carries `null` in a nullable `decimal` field
- **THEN** it is accepted, and a non-nullable `decimal` field carrying `null` is rejected

### Requirement: The `decimal` contract is documented in TYPE-HANDLERS.md

`packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md` SHALL describe the `decimal` handler
as validate-and-format: its row in the handler table names the read conversion, and the document
states the contract — a `number` on read and on write, at most 15 significant digits — and the reason
for the bound (an IEEE 754 double round-trips at most 15 significant digits exactly).

#### Scenario: A developer finds the decimal contract in the handler docs

- **WHEN** a developer opens `TYPE-HANDLERS.md` to learn how a `decimal` field behaves
- **THEN** the `decimal` row names both the precision/scale validation and the string-to-number read
  conversion
- **AND** the document states the 15-significant-digit bound and why it exists

### Requirement: A scalar field schema entry may carry a description

`FieldSchemaScalar` SHALL accept an optional `description: string`. It is ADDITIVE: an entry without it is
exactly today's entry. It is metadata for readers of the schema (the MCP server); no type handler,
`sanitizeRecord` or `formatRecord` SHALL read it. `FieldSchemaRelation` SHALL NOT gain it.

#### Scenario: Described scalar entry type-checks
- **WHEN** a scalar entry declares `description: 'Retail price before taxes.'`
- **THEN** it compiles as a `FieldSchemaScalar`

#### Scenario: Existing schemas compile unchanged
- **WHEN** every `*.field-schema.ts` emitted before this change is compiled
- **THEN** it compiles with no change
