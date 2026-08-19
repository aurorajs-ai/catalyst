## MODIFIED Requirements

### Requirement: FieldSchema with discriminated scalar and relation variants

El pipeline SHALL exponer `FieldSchema` como unión discriminada de dos variantes: `FieldSchemaScalar` (entries procesados por un type handler del registro `typeHandlers`) y `FieldSchemaRelation` (entries que disparan recursión sobre un schema target). El discriminante SHALL ser el campo `type`: cualquier valor distinto de `'relation'` corresponde a scalar; `'relation'` corresponde a relation.

`FieldSchemaScalar` mantiene los campos actuales (`name`, `type`, `nullable?`, `maxLength?`, `enumOptions?`, `decimals?`, `rules?`) sin cambios, y añade un campo opcional `readonly?: boolean`. `FieldSchemaRelation` añade los campos `cardinality: 'one' | 'many'` y `target: () => FieldSchema[]`.

`readonly?: boolean` SHALL ser OPCIONAL y su ausencia SHALL significar exactamente el comportamiento actual, de modo que todo schema ya emitido siga siendo válido sin cambio alguno (aditivo y retrocompatible). Sólo `FieldSchemaScalar` lo declara: una entry `relation` no lo lleva, porque la pertenencia a una relación se gobierna por su entry hermana de escritura y sus `rules`. El campo es DECLARATIVO — describe una propiedad que el cliente no instancia ni modifica — y su único consumidor de runtime SHALL ser la dirección de ESCRITURA (`sanitizeRecord`), nunca la de lectura.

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

- **WHEN** un `FieldSchema` contiene `{ name: 'status', type: 'enum', nullable: false, enumOptions: ['PENDING', 'DONE'], readonly: true }`
- **THEN** la entry SHALL type-check como `FieldSchemaScalar` sin cast ni ensanchamiento

#### Scenario: A schema without the flag keeps its current behavior

- **WHEN** un `FieldSchema` ya existente no declara `readonly` en ninguna entry
- **THEN** el pipeline SHALL comportarse exactamente igual que antes de introducir el campo, tanto en lectura como en escritura

## ADDED Requirements

### Requirement: Una entry `readonly` presente en el payload de escritura es rechazada

`sanitizeRecord` SHALL rechazar la escritura cuando una entry scalar declara `readonly: true` y su `name` está PRESENTE en el payload: en ese caso SHALL acumular un error en el mismo `errorSink` que ya usan los type handlers y SHALL SALTAR `handler.validate` y `handler.sanitize` de esa entry. El error SHALL viajar por el canal existente y surgir en la única `BadRequestException` (400) que el pipeline ya lanza en la llamada raíz (`pathPrefix === ''`), con la forma establecida `{"message":["<field>: <reason>"], …}`.

El mensaje SHALL construirse con un helper compartido declarado en el mismo módulo que `buildUnregisteredTypeErrorMessage` (`shared/type-handler.types.ts`), para que el wording de los errores propios del pipeline no derive entre call sites, y SHALL respetar la forma `${fieldName}: <reason>` con el mismo dot-path que el resto del pipeline (incluyendo el índice de array para `cardinality: 'many'`).

Rechazar y NO descartar en silencio es normativo. GraphQL ya rechaza el campo (no existe en el input type generado, así que es un error de validación de unknown field); descartarlo en silencio en REST dejaría REST permisivo y GraphQL estricto — la incoherencia exacta que este contrato elimina. La clase de error es del CLIENTE, así que va por `errorSink` (400) y NO por la vía `InternalServerErrorException` (500) reservada a la deriva de configuración del servidor (`assertSchemaCoverage`).

Una entry sin `readonly`, o con `readonly` ausente del payload, SHALL seguir el camino actual sin cambio observable alguno.

#### Scenario: Readonly field present in the payload raises a 400

- **WHEN** `sanitizeRecord` procesa `{ name: 'x', status: 'DONE' }` con un schema cuya entry `status` declara `readonly: true`
- **THEN** la llamada raíz SHALL lanzar `BadRequestException` con un mensaje que nombra `status`
- **AND** el valor `'DONE'` NO SHALL aparecer en ningún resultado devuelto

#### Scenario: Readonly field absent from the payload changes nothing

- **WHEN** `sanitizeRecord` procesa `{ name: 'x' }` con el mismo schema (la entry `status` declara `readonly: true`)
- **THEN** la llamada SHALL devolver el payload sanitizado sin error, exactamente como si la entry no declarase el flag

#### Scenario: The readonly branch precedes validate and sanitize

- **WHEN** el payload trae la clave readonly con un valor que ADEMÁS violaría su type handler (p. ej. un valor fuera de `enumOptions`)
- **THEN** el error acumulado SHALL ser el de campo readonly
- **AND** `handler.validate` y `handler.sanitize` de esa entry NO SHALL ejecutarse

#### Scenario: Nested readonly field accumulates with dot-path

- **WHEN** una entry `relation` con `cardinality: 'many'` recursa sobre un target cuya entry `status` declara `readonly: true` y el elemento `[1]` trae esa clave
- **THEN** el mensaje acumulado SHALL nombrar el campo como `<relation>[1].status`
- **AND** SHALL surgir junto al resto de errores del árbol en la única excepción de la raíz

#### Scenario: The read direction is untouched

- **WHEN** `formatRecordInPlace` procesa un record cuyo schema declara una entry con `readonly: true`
- **THEN** SHALL formatear y devolver el valor exactamente igual que para la misma entry sin el flag
- **AND** NO SHALL existir ninguna rama `readonly` en `format-record.functions.ts`

#### Scenario: Mass assignment of unknown keys stays out of scope

- **WHEN** el payload trae una clave que no existe en NINGUNA entry del schema
- **THEN** `sanitizeRecord` SHALL seguir comportándose como hoy (la clave sobrevive en el clon superficial `{ ...payload }`), porque este requirement gobierna las entries DECLARADAS como `readonly`, no el whitelisting del payload

### Requirement: El contrato `readonly` queda documentado en TYPE-HANDLERS.md

La documentación del módulo (`src/modules/type-handlers/TYPE-HANDLERS.md`) SHALL describir el campo `readonly?` de `FieldSchemaScalar` en una sección propia, con: la forma canónica de la entry, que el rechazo se acumula en `errorSink` y surge como la `BadRequestException` (400) de la raíz, que la dirección de LECTURA (`formatRecordInPlace`) no se ve afectada en absoluto, y que una escritura que el propio servidor hace a través de un servicio no cruza el decorador y por tanto no cruza el rechazo.

La sección SHALL advertir explícitamente de que decorar un servicio con `@ApplySchema` o `@Sanitize` convertiría cada cascada interna en un `400`, y SHALL dejar claro que `readonly` NO enmascara el valor (eso es `secret` / `password`) ni introduce whitelisting del payload.

#### Scenario: Onboarding developer finds the readonly contract in docs

- **WHEN** un desarrollador abre `TYPE-HANDLERS.md` buscando qué hace `readonly` en un `FieldSchema`
- **THEN** encuentra la sección dedicada con la forma de la entry, el error que produce, y las dos exenciones (lectura y escritura por servicio)
