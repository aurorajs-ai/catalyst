# field-schema-generator Specification

## Purpose
TBD - created by archiving change emit-relation-field-schema-entries. Update Purpose after archive.
## Requirements
### Requirement: Scalar entry emission preserved

El generador SHALL seguir emitiendo cada property del YAML cuyo `type` NO sea `relationship` como una entry scalar del `FieldSchema`, con los campos canónicos (`name`, `type`, `nullable`, `maxLength`, `enumOptions`, `decimals`, `rules`) según ya hace hoy, más los campos `readOnly` y `createOnly` cuando la property los declara. Las properties que declaren un bloque `relationship` de tipo `many-to-one` (shape 1) también preservan su entry scalar del FK en el output — la entry de relación se emite ADEMÁS, no EN LUGAR de.

`readOnly: true` SHALL emitirse en la entry scalar SÓLO cuando la property lo declara con valor `true`, bajo la grafía CANÓNICA `readOnly` y nunca bajo el alias deprecado `readonly`, aunque el YAML de origen use el alias: el loader lo normaliza antes de llegar al mapper, de modo que el código recién generado sólo contiene la grafía nueva. `createOnly: true` SHALL emitirse con la misma regla. Una property sin flags SHALL emitir su entry byte a byte como hoy, sin ninguna de las dos claves. La entry `relation` (shapes 1 y 2) NUNCA SHALL llevar ninguno de los dos flags.

El motivo de emitirlos es que el `FieldSchema` es la ÚNICA declaración que el backend lee en cada escritura: sin la clave, el flag sería un contrato sólo de tiempo de compilación, y está MEDIDO que eso no impide la escritura (ver `readonly-property-semantics`). Los dos flags son mutuamente excluyentes sobre una misma property y el loader rechaza la combinación antes de generar nada, de modo que una entry emitida NUNCA SHALL llevar los dos.

#### Scenario: Simple scalar property emits single scalar entry

- **WHEN** un YAML declara `{ name: 'email', type: 'varchar', maxLength: 128, nullable: true }` sin bloque `relationship`
- **THEN** el `FieldSchema` generado contiene exactamente una entry `{ name: 'email', type: 'varchar', maxLength: 128, nullable: true }`

#### Scenario: Many-to-one property keeps its FK entry

- **WHEN** un YAML declara `{ name: 'clientId', type: 'id', nullable: false, relationship: { type: 'many-to-one', aggregateName: 'OAuthClient', modulePath: 'o-auth/client', field: 'client' } }`
- **THEN** el `FieldSchema` generado contiene la entry scalar `{ name: 'clientId', type: 'id', nullable: false, maxLength: 36 }` (la derivación de `maxLength` para `id` ya existe; no cambia)

#### Scenario: Readonly property emits the flag in its scalar entry

- **WHEN** un YAML declara `{ name: 'status', type: 'enum', nullable: false, enumOptions: ['PENDING', 'DONE'], defaultValue: 'PENDING', readOnly: true }`
- **THEN** la entry scalar generada declara `readOnly: true` además de `name`, `type`, `nullable` y `enumOptions`

#### Scenario: The deprecated YAML spelling still emits the canonical key

- **WHEN** un YAML declara la misma property con el alias deprecado `readonly: true`
- **THEN** la entry scalar generada declara `readOnly: true`
- **AND** NO declara `readonly`

#### Scenario: CreateOnly property emits the flag in its scalar entry

- **WHEN** un YAML declara `{ name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true }`
- **THEN** la entry scalar generada declara `createOnly: true` además de `name`, `type`, `nullable` y `maxLength`

#### Scenario: Property without the flag emits no readonly key

- **WHEN** un YAML declara una property sin `readOnly`, sin `readonly` y sin `createOnly` (o con cualquiera de ellos en `false`)
- **THEN** la entry scalar generada NO contiene ninguna de esas claves

#### Scenario: The relation entry of a readonly FK does not carry the flag

- **WHEN** un YAML declara `{ name: 'clientId', type: 'id', nullable: false, createOnly: true, relationship: { type: 'many-to-one', … } }`
- **THEN** la entry scalar del FK declara `createOnly: true`
- **AND** la entry `relation` emitida a continuación NO declara ni `createOnly` ni `readOnly`

### Requirement: Relation entry emission for FK scalar with relationship (dual emission)

El generador SHALL emitir una entry `relation` adicional por cada property cuyo `type` NO sea `'relationship'` pero declare un bloque `relationship`. Esa entry SHALL tener `type: 'relation'`, `name` igual al alias de la asociación (ver reglas de resolución de `name` abajo), `cardinality` derivada del `relationship.type`, y `target: () => <AggregateName>FieldSchema` como thunk. La entry de relación SHALL posicionarse inmediatamente después de su scalar correspondiente en el array.

Mapping de cardinalidad en shape 1:

- `relationship.type === 'many-to-one'` → `cardinality: 'one'`
- `relationship.type === 'one-to-one'` → `cardinality: 'one'` (owning side: la tabla posee la FK)
- `relationship.type === 'one-to-many'` en shape 1 → YAML inválido (un FK escalar no puede apuntar a una colección); el generador SHALL fallar con error descriptivo
- `relationship.type === 'many-to-many'` en shape 1 → YAML inválido (many-to-many requiere pivot, no FK escalar directa); el generador SHALL fallar con error descriptivo

El `name` de la entry de relación SHALL resolverse con esta prioridad:

1. Si `relationship.field` está presente, usarlo.
2. Si el nombre de la property termina en `Id` (case-insensitive), el `name` de la relación es la property sin el sufijo `Id` (p. ej. `clientId` → `client`, `ownerAccountId` → `ownerAccount`).
3. En cualquier otro caso, el generador SHALL fallar con un error que mencione el aggregate, la property, y la instrucción explícita de añadir `relationship.field`.

#### Scenario: Many-to-one with explicit field emits relation entry with that alias

- **WHEN** un YAML declara `{ name: 'clientId', type: 'id', relationship: { type: 'many-to-one', aggregateName: 'OAuthClient', modulePath: 'o-auth/client', field: 'client' } }`
- **THEN** el output contiene (inmediatamente después de la entry scalar de `clientId`) la entry `{ name: 'client', type: 'relation', cardinality: 'one', target: () => OAuthClientFieldSchema }`

#### Scenario: Many-to-one without field falls back to name minus Id

- **WHEN** un YAML declara `{ name: 'accountId', type: 'id', relationship: { type: 'many-to-one', aggregateName: 'IamAccount', modulePath: 'iam/account' } }` sin `relationship.field`
- **THEN** el output contiene la entry `{ name: 'account', type: 'relation', cardinality: 'one', target: () => IamAccountFieldSchema }`

#### Scenario: Many-to-one without field and without Id suffix fails

- **WHEN** un YAML declara `{ name: 'owner', type: 'id', relationship: { type: 'many-to-one', aggregateName: 'IamUser', modulePath: 'iam/user' } }` sin `relationship.field` y `owner` no termina en `Id`
- **THEN** el generador lanza error con mensaje que incluye el aggregate, la property, y pide añadir `relationship.field`

#### Scenario: One-to-one owning side with FK scalar emits dual entries

- **WHEN** un YAML declara `{ name: 'accountId', type: 'id', nullable: false, relationship: { type: 'one-to-one', aggregateName: 'IamAccount', modulePath: 'iam/account', field: 'account' } }` (caso real: `IamUser.accountId`)
- **THEN** el output contiene la entry scalar `{ name: 'accountId', type: 'id', nullable: false, maxLength: 36 }` seguida inmediatamente de `{ name: 'account', type: 'relation', cardinality: 'one', target: () => IamAccountFieldSchema }`

#### Scenario: One-to-many with FK scalar fails generation

- **WHEN** un YAML declara una property con `type: 'id'` y `relationship: { type: 'one-to-many', ... }` (combinación inválida)
- **THEN** el generador lanza error explicando que `one-to-many` no puede convivir con un FK escalar y que la relación debe declararse como shape 2 (`type: 'relationship'`)

#### Scenario: Many-to-many with FK scalar fails generation

- **WHEN** un YAML declara una property con `type: 'id'` y `relationship: { type: 'many-to-many', ... }` (combinación inválida)
- **THEN** el generador lanza error explicando que `many-to-many` requiere pivot y debe declararse como shape 2 con bloque `pivot`

### Requirement: Relation entry emission for type relationship (single emission)

El generador SHALL emitir UNA entry `relation` por cada property con `type: 'relationship'` (shape 2). La entry SHALL tener `name` igual al nombre de la property, `type: 'relation'`, `cardinality` derivada del `relationship.type`, y `target` como thunk al schema del aggregate target.

Mapping de cardinalidad en shape 2:
- `relationship.type === 'one-to-one'` → `cardinality: 'one'` (inverse side: la tabla NO posee la FK; la misma cardinalidad `one-to-one` también puede aparecer en shape 1 como owning side — el generador discrimina por `prop.type`)
- `relationship.type === 'one-to-many'` → `cardinality: 'many'`
- `relationship.type === 'many-to-many'` → `cardinality: 'many'`
- `relationship.type === 'many-to-one'` en una property con `type: 'relationship'` es un YAML inválido (la "owning side" de many-to-one siempre tiene FK escalar, debe declararse como shape 1) — el generador SHALL fallar con error descriptivo

#### Scenario: One-to-one emits relation with cardinality one

- **WHEN** un YAML declara `{ name: 'user', type: 'relationship', relationship: { type: 'one-to-one', aggregateName: 'IamUser', modulePath: 'iam/user' } }`
- **THEN** el output contiene la entry `{ name: 'user', type: 'relation', cardinality: 'one', target: () => IamUserFieldSchema }`

#### Scenario: One-to-many emits relation with cardinality many

- **WHEN** un YAML declara `{ name: 'fields', type: 'relationship', relationship: { type: 'one-to-many', singularName: 'field', aggregateName: 'KitchenSinkField', modulePath: 'kitchen-sink/field' } }`
- **THEN** el output contiene la entry `{ name: 'fields', type: 'relation', cardinality: 'many', target: () => KitchenSinkFieldFieldSchema }`

#### Scenario: Many-to-many emits relation with cardinality many

- **WHEN** un YAML declara `{ name: 'roles', type: 'relationship', relationship: { type: 'many-to-many', singularName: 'role', aggregateName: 'IamRole', modulePath: 'iam/role', pivot: { ... } } }`
- **THEN** el output contiene la entry `{ name: 'roles', type: 'relation', cardinality: 'many', target: () => IamRoleFieldSchema }`

### Requirement: Pivot ignored in parent aggregate emission

El generador SHALL IGNORAR el bloque `relationship.pivot` al emitir el `FieldSchema` del aggregate padre en relaciones many-to-many. Ninguna entry del padre apunta al aggregate pivot. El pivot se emite como módulo independiente cuando su propio `*.module.yaml` se genera; sus entries `relation` shape 1 hacia los dos extremos siguen las reglas normales de many-to-one.

#### Scenario: Parent aggregate has no entry pointing to pivot

- **WHEN** un YAML many-to-many tiene `pivot: { aggregateName: 'IamRoleAccount', ... }`
- **THEN** el `FieldSchema` del padre NO contiene ninguna entry `target: () => IamRoleAccountFieldSchema`

#### Scenario: Pivot module generates its own FieldSchema independently

- **WHEN** el generador procesa el pivot (como módulo independiente con su propio `aggregateProperties`)
- **THEN** el `FieldSchema` del pivot contiene las entries scalar de `roleId` y `accountId` + las entries `relation` derivadas de sus bloques `relationship` many-to-one (shape 1)

### Requirement: Import path derivation and deduplication

Por cada aggregate target referenciado por una entry `relation`, el fichero generado SHALL incluir un import top-level `import { <AggregateName>FieldSchema } from '@app/<modulePath>/domain';` — el **sub-barrel público `domain`** del módulo destino, NUNCA su barrel raíz `@app/<modulePath>`. El barrel raíz se ejecuta ENTERO en runtime y arrastra los services, handlers, repository y tabla del módulo destino al grafo del importador; cuando dos módulos se relacionan entre sí eso cierra una arista barrel-a-barrel y un ciclo en el grafo de módulos. El sub-barrel `domain` es superficie pública acotada (caso 2 de `HR-BARRELS-004`, la misma forma que `HR-MODGRAPH-001` obliga a usar en `@aurora/modules/authentication/domain/ports`), no un deep-path a un fichero de implementación (caso 3, prohibido). Los imports SHALL deduplicarse: si dos entries `relation` del mismo fichero apuntan al mismo aggregate, el import aparece una sola vez. La deduplicación y el orden alfabético SHALL delegarse al helper estándar `it.gen.importManager()`.

Los imports SHALL ser `import` normales (no `import type`) porque el thunk `target: () => Schema` necesita la referencia runtime. El thunk NO cambia: su pereza nunca fue el problema — lo eager es el especificador del import, no la referencia de valor.

El generador NO SHALL condicionar la forma emitida a la existencia previa del `domain/index.ts` del destino: todo módulo que emite un `*.field-schema.ts` emite también ese sub-barrel, así que el destino de una entry `relation` siempre lo tiene. Un destino sin `domain/index.ts` es un defecto de generación del módulo destino, no un caso a degradar al barrel raíz.

#### Scenario: Single target generates single import

- **WHEN** un aggregate tiene una sola entry `relation` apuntando a `IamUser`
- **THEN** el fichero contiene una línea `import { IamUserFieldSchema } from '@app/iam/user/domain';`

#### Scenario: Root module barrel is never emitted for a relation target

- **WHEN** el generador emite los imports de un fichero con al menos una entry `relation`
- **THEN** ningún import del fichero tiene la forma `from '@app/<bc>/<module>'` sin el sufijo `/domain`

#### Scenario: Multiple entries to same target dedupe imports

- **WHEN** un aggregate tiene dos entries `relation` apuntando ambas a `IamAccount` (p. ej. `owner` y `assignee`)
- **THEN** el fichero contiene exactamente un import de `IamAccountFieldSchema`, con specifier `@app/iam/account/domain`

#### Scenario: Type-only import not used

- **WHEN** el generador emite un import para un target de relación
- **THEN** el import es `import { X } from '...'`, NO `import type { X } from '...'`

### Requirement: Target thunk wraps the schema reference

Cada entry `relation` SHALL serializar su campo `target` como una función arrow sin parámetros que retorna el identificador importado: `target: () => <AggregateName>FieldSchema`. El generador NO SHALL emitir referencia directa (`target: <AggregateName>FieldSchema`).

#### Scenario: Target is always a thunk in emitted output

- **WHEN** cualquier entry `relation` se emite
- **THEN** el campo `target` en el código serializado es `() => <Identifier>`, nunca una referencia desnuda

#### Scenario: Thunk enables bidirectional schemas

- **WHEN** dos aggregates A y B se referencian mutuamente vía entries `relation`
- **THEN** ambos ficheros compilan sin error de import cíclico; en runtime, los thunks se invocan tras el bootstrap y ambos schemas están disponibles

### Requirement: Name collision between shape 1 alias and shape 2 name fails generation

Si la expansión shape 1 (FK + relation con alias) produce un `name` que colisiona con otra property shape 2 del mismo aggregate (o con otro alias de otra shape 1), el generador SHALL fallar con error que cite ambos orígenes y la property a renombrar.

#### Scenario: Collision between computed alias and existing property

- **WHEN** un YAML tiene `{ name: 'clientId', type: 'id', relationship: { type: 'many-to-one', field: 'client', ... } }` Y además `{ name: 'client', type: 'relationship', relationship: { type: 'one-to-one', ... } }`
- **THEN** el generador falla con error identificando ambas properties y el nombre duplicado `client`

### Requirement: Header and source trace preserved in generated output

El generador SHALL mantener el header `@aurora-catalyst-generated` + `@source blueprint/<path>.module.yaml` al inicio del fichero generado. Las entries `relation` añadidas NO SHALL alterar la presencia ni el formato de este header.

#### Scenario: Header remains at top of file

- **WHEN** se regenera un `*.field-schema.ts` que ahora incluye entries `relation`
- **THEN** las primeras líneas del fichero siguen siendo el comment block con `@aurora-catalyst-generated` y `@source ...`

#### Scenario: The source trace names the module definition file

- **WHEN** se genera el `*.field-schema.ts` del módulo `iam/account`
- **THEN** el header contiene `@source blueprint/iam/account.module.yaml`
- **AND** el comentario de documentación del field schema dice `derived from blueprint/iam/account.module.yaml.`
- **AND** ninguna línea del fichero contiene `.aurora.yaml`

### Requirement: Upstream dependency bump to core-back with schema-pipeline

El `package.json` del CLI SHALL requerir una versión mínima de `@aurorajs.dev/core-back` que incluya la capability `schema-pipeline` (esto es, el change `recursive-schema-pipeline` archivado). Versiones previas ignoran las entries `relation`, dejando el fix inerte.

#### Scenario: Fresh install of CLI resolves compatible core-back

- **WHEN** un proyecto instala la nueva versión del CLI desde cero
- **THEN** npm/pnpm instala una versión de `@aurorajs.dev/core-back` que soporta `FieldSchema` con variant `relation`

### Requirement: Roadmap entry closed for SPEC-07

`ROADMAP.md` del repositorio SHALL actualizarse para marcar SPEC-07 (formatRecord recursivo) como completado tras la landing combinada del change upstream y este. La sección "Mitigación mientras no este listo" SHALL eliminarse porque el workaround deja de aplicar.

#### Scenario: Roadmap reflects closure

- **WHEN** se inspecciona `ROADMAP.md` tras el merge de este change
- **THEN** SPEC-07 aparece marcado como completo, con referencia a la versión del CLI + core-back que cierra el fix

### Requirement: Required many-to-many emits a sibling write-key array entry

El generador SHALL emitir, para cada property con `type: 'relationship'` de tipo `many-to-many` cuyo flag `nullable` sea `false`, una entry scalar ADICIONAL en el `FieldSchema` que gobierna la clave de escritura `<singular>Ids`. Esta entry se emite ADEMÁS de la entry `relation` existente (dual emission), NO en su lugar. La entry SHALL tener la forma `{ name: '<singular>Ids', type: 'array', nullable: false, rules: { minLength: 1, translationKey: '<bc-kebab>.error.<moduleCamel><FieldPascal>Required' } }`, donde `<singular>` es `relationship.singularName`, `<moduleCamel>` es el `moduleName` del aggregate en camelCase (NO el `aggregateName` — decisión revisada tras Judgment Day round 1, F3: coincide con el precedente hand-written de producción y evita la duplicación del bounded context, ya presente en `<bc-kebab>`), `<FieldPascal>` es el nombre de la property en PascalCase, y `<bc-kebab>` es el bounded context en kebab-case. Cuando el flag `nullable` es `true` (relación opcional), el generador NO SHALL emitir esta entry hermana — solo la entry `relation` normal. El `translationKey` transporta la clave i18n que el runtime (`ArrayTypeHandler`) usa al lanzar el error de mínimo, alineada con la clave sembrada por el seeding i18n del frontend.

#### Scenario: required many-to-many emits relation entry plus sibling array entry

- **WHEN** un YAML declara `{ name: 'roles', type: 'relationship', nullable: false, relationship: { type: 'many-to-many', singularName: 'role', aggregateName: 'IamRole', modulePath: 'iam/role', pivot: { ... } } }` en el módulo `user` (bounded context `iam`, aggregate `IamUser`)
- **THEN** el `FieldSchema` contiene la entry `{ name: 'roles', type: 'relation', cardinality: 'many', target: () => IamRoleFieldSchema }` Y ADEMÁS la entry `{ name: 'roleIds', type: 'array', nullable: false, rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' } }`

#### Scenario: optional many-to-many emits only the relation entry

- **WHEN** un YAML declara la misma relación many-to-many pero con `nullable: true`
- **THEN** el `FieldSchema` contiene únicamente la entry `relation` (`{ name: 'roles', type: 'relation', cardinality: 'many', ... }`) y NO contiene ninguna entry `{ name: 'roleIds', ... }`

#### Scenario: sibling entry carries both minLength and translationKey rules

- **WHEN** se emite la entry hermana `<singular>Ids` para una relación m2m obligatoria
- **THEN** su campo `rules` contiene AMBOS `minLength: 1` y `translationKey: '<bc-kebab>.error.<moduleCamel><FieldPascal>Required'`, y el template del `*.field-schema.ts` renderiza los dos dentro del MISMO objeto `rules` (una única entrada, no dos claves separadas)

#### Scenario: hyphenated bounded context kebab-cases correctly in the translationKey

- **WHEN** un YAML declara una relación many-to-many obligatoria en el módulo `equipment` del bounded context `production-planning` (property `processes`)
- **THEN** la `translationKey` emitida es `production-planning.error.equipmentProcessesRequired` — el bounded context hyphenated se preserva literal (ya está en kebab-case) y NO se duplica ni se transforma a camelCase

#### Scenario: non-many-to-many required relationships do not emit the sibling entry

- **WHEN** un YAML declara una relación `one-to-many` o una FK `many-to-one` con `nullable: false`
- **THEN** el `FieldSchema` NO contiene una entry hermana `<singular>Ids` de tipo `array` con `rules.minLength` (la regla aplica solo a many-to-many, cuyo widget de formulario ya exige el mínimo)

### Requirement: Missing owner context fails loudly instead of emitting a malformed key

Cuando el generador necesita emitir la entry hermana `<singular>Ids` (relación m2m con `nullable: false`) pero no recibe el contexto `owner` (`boundedContextName`/`moduleName`) necesario para derivar la `translationKey`, SHALL lanzar un error explícito en vez de derivar una clave malformada (p. ej. con segmentos vacíos `..error.RolesRequired`). Este contexto es SIEMPRE provisto por el call site real (el template `.eta`, que lee `it.schema.boundedContextName`/`it.schema.moduleName`) — el fallo solo es alcanzable por un caller que invoque `buildFieldSchemaEntries` directamente sin `owner`, y debe fallar de forma clara en vez de silenciosa.

#### Scenario: owner missing for a required many-to-many throws instead of deriving an empty-segment key

- **WHEN** `buildFieldSchemaEntries` procesa una property m2m con `nullable: false` y se invoca SIN el tercer argumento `owner`
- **THEN** lanza un `Error` con un mensaje que identifica la property afectada, en vez de devolver una entry con `translationKey: '.error.RolesRequired'` (segmentos de bc/módulo vacíos)

### Requirement: Recognized property types are backed by a core-back handler

Every property `type` the generator recognizes — that it will resolve through its type-keyed maps and emit into a `*.field-schema.ts` entry for `aurora-core-back`'s `typeHandlers` registry — MUST be backed by a registered runtime handler. The generator SHALL NOT recognize `encrypted`: it is absent from the `PropertyType` union, from every type-keyed map in `config.ts` (`JAVASCRIPT_TYPES`, `JAVASCRIPT_MODEL_TYPES`, `SWAGGER_TYPES`, `GRAPHQL_TYPES`, `DASHBOARD_COLUMN_TYPES`, `UNACCENT_MAP`, `QUOTATION_TYPES`, `DRIZZLE_COLUMNS`, `DTO_TYPES`), from the `PROPERTY_TYPE` enum, and from the mocker. A `type: encrypted` declaration SHALL be rejected upstream by `aurora-json-schema` validation before generation is reached.

#### Scenario: `encrypted` is not a member of the property-type vocabulary

- **WHEN** the generator's `PropertyType` union and its type-keyed maps are inspected
- **THEN** none of them SHALL contain an `encrypted` entry
- **AND** the `PROPERTY_TYPE` enum SHALL NOT expose an `ENCRYPTED` constant

#### Scenario: a YAML declaring `type: encrypted` fails validation

- **WHEN** a `*.module.yaml` declares a property with `type: encrypted`
- **THEN** validation against `aurora-2.0.json` SHALL fail because `encrypted` is not in the `type` enum
- **AND** generation SHALL NOT proceed to emit a module for that schema

#### Scenario: retirement leaves no residual reference

- **WHEN** the generator source tree (`src/generator/**`) is searched for `encrypted` as a property type
- **THEN** no type-keyed map, union member, enum constant, or mocker case SHALL reference it
- **AND** the only remaining `encrypted` strings SHALL be unrelated (SOPS `.env` prose in `src/deploy/**`)

### Requirement: Unrecognized property types fail fast at schema load time, before any file is generated

`loadSchema` SHALL reject a `*.module.yaml` declaring any `aggregateProperties[].type` that is not a member of the recognized property-type vocabulary — including an array property's `arrayOptions.type`, and a type nested inside a many-to-many relationship's `pivot.aggregateProperties`. The rejection MUST happen before `loadSchema` returns (i.e. before `addDefaults` completes and before any generator handler writes a file), and the error MUST be actionable: it MUST name the offending `<boundedContextName>/<moduleName>.<propertyName>`, the received type, and the full list of valid types.

#### Scenario: an invented property type is rejected at load time with an actionable error

- **WHEN** a `*.module.yaml` declares a property with a `type` that is not in the recognized vocabulary
- **THEN** `loadSchema` SHALL throw before returning the schema
- **AND** the error message SHALL include the bounded-context/module/property path, the received type, and the list of valid types
- **AND** the error SHALL NOT be an inactionable low-level `TypeError` such as "is not a function"

#### Scenario: the retired `encrypted` type receives a specific remedy

- **WHEN** a property declares `type: encrypted`
- **THEN** the load-time error SHALL additionally state that `encrypted` was retired and recommend `varchar` (same storage, plaintext) or `secret` (masked-on-read) depending on intent

#### Scenario: an unrecognized type nested inside a many-to-many pivot is also rejected

- **WHEN** a many-to-many relationship's `pivot.aggregateProperties` contains a property whose `type` is not recognized
- **THEN** `loadSchema` SHALL throw the same actionable error, scoped to the pivot's own bounded context and module name

#### Scenario: an unrecognized array element type is rejected

- **WHEN** a property has `type: array` and its `arrayOptions.type` is not a recognized type
- **THEN** `loadSchema` SHALL throw the same actionable error

### Requirement: A `decimal` precision above 15 fails fast at schema load time

A `decimal` field is exchanged as a JavaScript `number` on read and on write (see `schema-pipeline`),
and a `number` round-trips at most 15 significant digits exactly. The generator SHALL therefore
reject, at schema load time, any property with `type: decimal` whose `decimals: [precision, scale]`
declares a `precision` greater than 15 — including a property nested inside a many-to-many
relationship's `pivot.aggregateProperties`. The rejection MUST happen before any generator handler
writes a file, with the same timing as the load-time rejection of an unrecognized property type.

The error MUST be actionable: it MUST name the offending `<boundedContextName>/<moduleName>.<propertyName>`,
the declared precision, the maximum of 15, the reason (a JavaScript number round-trips at most 15
significant digits), and a remedy (declare a precision of at most 15).

A precision of exactly 15, and a `decimal` without `decimals`, SHALL load as they do today.

#### Scenario: A precision above 15 is rejected at load time with an actionable error

- **WHEN** a `*.module.yaml` declares a property with `type: decimal` and `decimals: [16, 14]`
- **THEN** loading the schema fails before any file is generated
- **AND** the error names the bounded-context/module/property path, the declared precision 16, the
  maximum of 15, the reason, and the remedy

#### Scenario: A precision of 15 loads

- **WHEN** a `*.module.yaml` declares a property with `type: decimal` and `decimals: [15, 2]`
- **THEN** the schema loads without error

#### Scenario: A precision above 15 inside a many-to-many pivot is also rejected

- **WHEN** a many-to-many relationship's `pivot.aggregateProperties` contains a `decimal` property
  with `decimals: [16, 2]`
- **THEN** loading the schema fails with the same actionable error, scoped to the pivot's own bounded
  context and module name

#### Scenario: No schema in the repository declares a precision above 15

- **WHEN** every `blueprint/**/*.module.yaml` in the repository is loaded (as every `catalyst generate`
  run does while it discovers cross-BC relations)
- **THEN** none of them is rejected by this gate — `latitude` is declared `decimals: [9, 7]` and
  `longitude` `decimals: [10, 7]` wherever they appear, `business-partner-portal/partner-address`
  included

### Requirement: An i18n-table aggregate declares its companion relation

For an aggregate with `i18nStrategy: table` and at least one `isI18n: true` property, the generator
SHALL emit, in the aggregate's `FieldSchema`, a relation entry named after the companion relation
label (`<module>I18n`, the same label the Drizzle relations entry and the read handlers use), with
`cardinality: 'many'` and a target thunk that returns the companion's own `FieldSchema`. The
generator SHALL emit that target in the SAME file as `<AggregateName>I18nFieldSchema`, with one
scalar entry per companion column (`id`, `rowId`, the parent foreign key, `langId`, each translated
property with its declared YAML type and constraints, and the auditing timestamps). The companion's
relation back to its parent SHALL NOT be declared, and neither SHALL any other relation without a
consumer. An aggregate without `i18nStrategy: table`, or without `isI18n` properties, SHALL keep its
`FieldSchema` byte for byte.

#### Scenario: A table-i18n aggregate emits the companion relation and target

- **WHEN** the generator renders the `FieldSchema` of `common/country` (`i18nStrategy: table`, translated `name`, `slug` and administrative-area labels)
- **THEN** `CommonCountryFieldSchema` SHALL contain `{ name: 'countryI18n', type: 'relation', cardinality: 'many', target: () => CommonCountryI18nFieldSchema }`
- **AND** the same file SHALL export `CommonCountryI18nFieldSchema` with scalar entries for `id`, `rowId`, `countryId`, `langId`, every translated property and `createdAt` / `updatedAt` / `deletedAt`

#### Scenario: The companion target declares no back-relation

- **WHEN** `CommonCountryI18nFieldSchema` is inspected
- **THEN** it SHALL contain no relation entry

#### Scenario: A translated property keeps its declared type in the companion target

- **WHEN** a translated property is declared `{ name: 'name', type: 'varchar', maxLength: 128, nullable: false }`
- **THEN** its entry in the companion target SHALL be `{ name: 'name', type: 'varchar', nullable: false, maxLength: 128, rules: { minLength: 1 } }`

#### Scenario: Non-table aggregates are unchanged

- **WHEN** the generator renders the `FieldSchema` of an aggregate with `i18nStrategy: embedded`, or with no `isI18n` property
- **THEN** the output SHALL contain no `<module>I18n` entry and no `<AggregateName>I18nFieldSchema` export

### Requirement: Custom-field value targets declare no back-relation

For an aggregate with `hasCustomFields: true`, the generated `<AggregateName>CustomFieldValueFieldSchema`
SHALL keep declaring only the value table's columns. The value table's relation back to its parent
SHALL NOT be declared, so the repository rejects any query that traverses it.

#### Scenario: The custom-field value target has no relation entries

- **WHEN** the generator renders the `FieldSchema` of an aggregate with `hasCustomFields: true`
- **THEN** `<AggregateName>CustomFieldValueFieldSchema` SHALL contain no relation entry
