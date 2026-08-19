## MODIFIED Requirements

### Requirement: Scalar entry emission preserved

El generador SHALL seguir emitiendo cada property del YAML cuyo `type` NO sea `relationship` como una entry scalar del `FieldSchema`, con los campos canónicos (`name`, `type`, `nullable`, `maxLength`, `enumOptions`, `decimals`, `rules`) según ya hace hoy, más el campo `readonly` cuando la property lo declara. Las properties que declaren un bloque `relationship` de tipo `many-to-one` (shape 1) también preservan su entry scalar del FK en el output — la entry de relación se emite ADEMÁS, no EN LUGAR de.

`readonly: true` SHALL emitirse en la entry scalar SÓLO cuando la property lo declara con valor `true`; una property sin el flag SHALL emitir su entry byte a byte como hoy, sin clave `readonly`. La entry `relation` (shapes 1 y 2) NUNCA SHALL llevar el flag. El motivo de emitirlo es que el `FieldSchema` es la ÚNICA declaración que el backend lee en cada escritura: sin la clave, `readonly` sería un contrato sólo de tiempo de compilación, y está MEDIDO que eso no impide la escritura (ver `readonly-property-semantics`).

#### Scenario: Simple scalar property emits single scalar entry

- **WHEN** un YAML declara `{ name: 'email', type: 'varchar', maxLength: 128, nullable: true }` sin bloque `relationship`
- **THEN** el `FieldSchema` generado contiene exactamente una entry `{ name: 'email', type: 'varchar', maxLength: 128, nullable: true }`

#### Scenario: Many-to-one property keeps its FK entry

- **WHEN** un YAML declara `{ name: 'clientId', type: 'id', nullable: false, relationship: { type: 'many-to-one', aggregateName: 'OAuthClient', modulePath: 'o-auth/client', field: 'client' } }`
- **THEN** el `FieldSchema` generado contiene la entry scalar `{ name: 'clientId', type: 'id', nullable: false, maxLength: 36 }` (la derivación de `maxLength` para `id` ya existe; no cambia)

#### Scenario: Readonly property emits the flag in its scalar entry

- **WHEN** un YAML declara `{ name: 'status', type: 'enum', nullable: false, enumOptions: ['PENDING', 'DONE'], defaultValue: 'PENDING', readonly: true }`
- **THEN** la entry scalar generada declara `readonly: true` además de `name`, `type`, `nullable` y `enumOptions`

#### Scenario: Property without the flag emits no readonly key

- **WHEN** un YAML declara una property sin `readonly` (o con `readonly: false`)
- **THEN** la entry scalar generada NO contiene la clave `readonly`

#### Scenario: The relation entry of a readonly FK does not carry the flag

- **WHEN** un YAML declara `{ name: 'clientId', type: 'id', nullable: false, readonly: true, relationship: { type: 'many-to-one', … } }`
- **THEN** la entry scalar del FK declara `readonly: true`
- **AND** la entry `relation` emitida a continuación NO declara `readonly`
