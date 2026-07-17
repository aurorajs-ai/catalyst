# field-schema-generator (delta)

## ADDED Requirements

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
