## MODIFIED Requirements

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
