# schema-pipeline Specification

## Purpose
TBD - created by archiving change recursive-schema-pipeline. Update Purpose after archive.
## Requirements
### Requirement: FieldSchema with discriminated scalar and relation variants

El pipeline SHALL exponer `FieldSchema` como unión discriminada de dos variantes: `FieldSchemaScalar` (entries procesados por un type handler del registro `typeHandlers`) y `FieldSchemaRelation` (entries que disparan recursión sobre un schema target). El discriminante SHALL ser el campo `type`: cualquier valor distinto de `'relation'` corresponde a scalar; `'relation'` corresponde a relation.

`FieldSchemaScalar` mantiene los campos actuales (`name`, `type`, `nullable?`, `maxLength?`, `enumOptions?`, `decimals?`, `rules?`) sin cambios, y añade tres campos opcionales: `readOnly?: boolean` (grafía canónica), `readonly?: boolean` (alias DEPRECADO de la anterior, conservado por la ventana de compatibilidad) y `createOnly?: boolean`. `FieldSchemaRelation` añade los campos `cardinality: 'one' | 'many'` y `target: () => FieldSchema[]`.

Los tres campos SHALL ser OPCIONALES y su ausencia SHALL significar exactamente el comportamiento actual, de modo que todo schema ya emitido siga siendo válido sin cambio alguno (aditivo y retrocompatible). Sólo `FieldSchemaScalar` los declara: una entry `relation` no los lleva, porque la pertenencia a una relación se gobierna por su entry hermana de escritura y sus `rules`. Los campos son DECLARATIVOS —describen qué puede escribir un cliente y cuándo— y su único consumidor de runtime SHALL ser la dirección de ESCRITURA (`sanitizeRecord`), nunca la de lectura.

`readonly?` SHALL estar marcado como deprecado en el propio tipo, SHALL significar exactamente lo mismo que `readOnly?` mientras la ventana esté abierta, y SHALL desaparecer en la siguiente MAJOR del paquete. El valor efectivo del flag SHALL resolverse como la grafía CANÓNICA cuando SÓLO ella está presente, o como el alias DEPRECADO cuando SÓLO él está presente; un schema que declare AMBAS grafías con valores distintos NO SHALL resolverse por adivinación ni por preferencia de grafía, sino que SHALL aplicar el valor MÁS ESTRICTO (`true` si CUALQUIERA de las dos grafías vale `true`) y SHALL emitir un aviso nombrando el campo y el valor resuelto. Preferir la grafía canónica sin mirar el valor del alias dejaría una entry `readOnly: false` + `readonly: true` convertirse silenciosamente en escribible.

Declarar `readOnly` (o su alias) y `createOnly` a la vez sobre la misma entry es una contradicción de contrato; el generador la rechaza en tiempo de carga y el runtime SHALL, si aun así la recibe, aplicar el rechazo más restrictivo (`readOnly`) y emitir un aviso, nunca escribir el valor.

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

#### Scenario: Scalar entry declares the optional readonly flag

- **WHEN** un `FieldSchema` contiene `{ name: 'status', type: 'enum', nullable: false, enumOptions: ['PENDING', 'DONE'], readOnly: true }`
- **THEN** la entry SHALL type-check como `FieldSchemaScalar` sin cast ni ensanchamiento

#### Scenario: Scalar entry declares the optional createOnly flag

- **WHEN** un `FieldSchema` contiene `{ name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true }`
- **THEN** la entry SHALL type-check como `FieldSchemaScalar` sin cast ni ensanchamiento

#### Scenario: The deprecated spelling still type-checks

- **WHEN** un `FieldSchema` emitido antes del renombrado contiene `{ name: 'status', type: 'enum', nullable: false, readonly: true }`
- **THEN** la entry SHALL seguir haciendo type-check como `FieldSchemaScalar` sin cast

#### Scenario: A schema without the flag keeps its current behavior

- **WHEN** un `FieldSchema` ya existente no declara `readOnly`, `readonly` ni `createOnly` en ninguna entry
- **THEN** el pipeline SHALL comportarse exactamente igual que antes de introducir los campos, tanto en lectura como en escritura

#### Scenario: Both spellings present and disagreeing fail closed

- **WHEN** un `FieldSchema` contiene `{ name: 'code', type: 'varchar', nullable: true, readOnly: false, readonly: true }`
- **THEN** el valor efectivo de `readOnly` SHALL ser `true` (el más estricto de los dos), nunca el de la grafía canónica tomado sin mirar el alias
- **AND** SHALL emitirse un aviso deduplicado por campo nombrando el valor resuelto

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

`formatRecord` SHALL propagar el argumento `timezone` sin modificación a todas las llamadas recursivas; `sanitizeRecord` SHALL hacer lo mismo al llamar a handlers en niveles anidados (p. ej. `TimestampTypeHandler.sanitize` que normaliza a UTC ISO).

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

### Requirement: Decorators surface remains unchanged

Los decoradores `@Format`, `@Sanitize` y `@ApplySchema` SHALL mantener firmas retrocompatibles con las previas al change: toda invocación existente —tanto la forma array `@ApplySchema(schema)` como la forma objeto `{ schema, payloadIndex }`— SHALL seguir compilando y comportándose exactamente igual. La recursión sigue siendo transparente al código que usa decoradores: ningún handler existente requiere modificación.

`@Sanitize` y `@ApplySchema` SHALL aceptar, en su forma objeto, una opción ADITIVA y opcional `operation?: 'create' | 'update'`, que SHALL propagarse a `sanitizeRecord` y SHALL tomar el valor `'create'` cuando se omite. `@Format` NO SHALL aceptarla: la dirección de lectura no conoce operaciones. `@ApplySchema` SHALL seguir componiéndose como `applyDecorators(Format(schema), Sanitize({ schema, payloadIndex, operation }))`.

Omitir la opción SHALL ser indistinguible del comportamiento previo para cualquier schema que no declare `createOnly`, de modo que ningún módulo ya generado cambie de salida ni de comportamiento.

#### Scenario: Existing handler with @Format recursa automáticamente al incluir relation entries en el schema

- **WHEN** un handler existente usa `@Format(IamAccountFieldSchema)` y el `IamAccountFieldSchema` es actualizado para incluir entries `relation` (emitidas por catalyst-cli)
- **THEN** el handler no requiere cambios de código; la recursión aplica automáticamente a cualquier record que venga con las keys de relación cargadas

#### Scenario: @ApplySchema continues composing sanitize and format as before

- **WHEN** un handler usa `@ApplySchema(schema)` sobre un payload con relación anidada
- **THEN** el decorador sanitiza el payload entero (root + nested) antes del método y formatea la respuesta entera (root + nested) después, sin cambios en la firma del decorador

#### Scenario: The operation option reaches the pipeline

- **WHEN** un handler usa `@ApplySchema({ schema, operation: 'update' })` sobre un payload que trae una clave `createOnly`
- **THEN** la llamada SHALL rechazarse con `BadRequestException` nombrando esa clave

#### Scenario: Omitting the operation preserves the previous behavior

- **WHEN** un handler usa `@ApplySchema(schema)` en forma array sobre un schema sin entries `createOnly`
- **THEN** el comportamiento SHALL ser idéntico al previo a este change, sin aviso ni error nuevo

### Requirement: Backward compatibility for schemas without relation entries

Un `FieldSchema` compuesto exclusivamente por entries scalar SHALL producir output byte-a-byte idéntico al producido por el pipeline previo al change. Ningún consumer existente que no actualice sus schemas SHALL observar diferencias de comportamiento.

#### Scenario: Existing project without regenerating schemas sees no change

- **WHEN** un proyecto consume `@aurorajs.dev/core-back` con el change aplicado pero sus `*.field-schema.ts` aún son los previos (sin entries `relation`)
- **THEN** todos los handlers siguen ejecutándose idénticos; ninguna respuesta cambia; ninguna validación cambia

#### Scenario: Serialization of FieldSchema JSON shape stays compatible

- **WHEN** un consumer serializa un `FieldSchema` legacy (sólo entries scalar) a JSON para debugging o logging
- **THEN** la forma serializada no contiene campos nuevos inesperados

### Requirement: Documentation updated in TYPE-HANDLERS.md

La documentación del módulo (`src/modules/type-handlers/TYPE-HANDLERS.md`) SHALL incluir una sección "Nested schemas via relation entries" que describa: la forma canónica de la entry, por qué `target` es un thunk, la semántica de path en errores, cómo se combina con los decoradores (sin cambios de firma), y qué queda fuera de scope (columnas del pivot).

#### Scenario: Onboarding developer finds the recursion contract in docs

- **WHEN** un desarrollador abre `TYPE-HANDLERS.md` buscando cómo validar datos anidados
- **THEN** encuentra la sección dedicada con ejemplo de entry `relation` y advertencia explícita sobre pivot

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


### Requirement: Una entry `readonly` presente en el payload de escritura es rechazada

`sanitizeRecord` SHALL rechazar la escritura cuando una entry scalar declara el flag y su `name` está PRESENTE en el payload, según la OPERACIÓN declarada:

- una entry cuyo valor efectivo de `readOnly` (grafía canónica, o el alias deprecado `readonly` cuando la canónica está ausente) es `true` SHALL rechazarse en CUALQUIER operación, create incluida;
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

#### Scenario: The deprecated spelling rejects identically

- **WHEN** `sanitizeRecord` procesa el mismo payload con un schema cuya entry `status` declara el alias deprecado `readonly: true` y ninguna grafía canónica
- **THEN** la llamada raíz SHALL lanzar `BadRequestException` nombrando `status`, exactamente igual que con la grafía canónica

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

### Requirement: El contrato `readonly` queda documentado en TYPE-HANDLERS.md

La documentación del módulo (`src/modules/type-handlers/TYPE-HANDLERS.md`) SHALL describir los campos `readOnly?` y `createOnly?` de `FieldSchemaScalar` en una sección propia, con: la forma canónica de cada entry, que el rechazo se acumula en `errorSink` y surge como la `BadRequestException` (400) de la raíz, que `createOnly` sólo rechaza cuando la operación declarada es `'update'` y que la operación por defecto es `'create'`, que la dirección de LECTURA (`formatRecordInPlace`) no se ve afectada en absoluto, y que una escritura que el propio servidor hace a través de un servicio no cruza el decorador y por tanto no cruza el rechazo.

La sección SHALL documentar además la VENTANA DE COMPATIBILIDAD del alias deprecado `readonly?`: que sigue aceptado con idéntico efecto, que el valor efectivo es la grafía canónica y, en su ausencia, el alias, que su uso emite un aviso deduplicado por campo, y en qué MAJOR del paquete deja de aceptarse. SHALL explicar por qué el alias existe: un proyecto que actualice el paquete sin regenerar conserva la grafía antigua en sus `*.field-schema.ts`, y leer sólo la canónica apagaría su guarda de escritura sin ningún error.

La sección SHALL advertir explícitamente de que decorar un servicio con `@ApplySchema` o `@Sanitize` convertiría cada cascada interna en un `400`, y SHALL dejar claro que ninguno de los dos flags enmascara el valor (eso es `secret` / `password`) ni introduce whitelisting del payload.

#### Scenario: Onboarding developer finds the readonly contract in docs

- **WHEN** un desarrollador abre `TYPE-HANDLERS.md` buscando qué hace `readOnly` en un `FieldSchema`
- **THEN** encuentra la sección dedicada con la forma de la entry, el error que produce, y las dos exenciones (lectura y escritura por servicio)

#### Scenario: Onboarding developer finds the createOnly contract in docs

- **WHEN** un desarrollador abre `TYPE-HANDLERS.md` buscando por qué un create acepta una clave que un update rechaza
- **THEN** encuentra documentado `createOnly`, la opción `operation` del decorador y su valor por defecto

#### Scenario: The deprecation window is findable without reading a changelog

- **WHEN** un desarrollador encuentra `readonly: true` en un `*.field-schema.ts` ya existente y busca si sigue siendo válido
- **THEN** encuentra en `TYPE-HANDLERS.md` que sigue aceptado, cuál es la grafía canónica y en qué MAJOR deja de aceptarse
