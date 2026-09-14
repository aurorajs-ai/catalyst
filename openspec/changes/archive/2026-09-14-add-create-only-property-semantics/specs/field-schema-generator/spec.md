## MODIFIED Requirements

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
