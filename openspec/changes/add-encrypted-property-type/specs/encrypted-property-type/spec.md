## Purpose

Defines the `encrypted` property type end to end: a per-record string that is stored as ciphertext, never returned on any read, and recoverable in clear only by server-side code that reads the column through the repository. It sits between `secret` (masked, stored in clear) and `password` (masked, one-way hash).

## ADDED Requirements

### Requirement: `encrypted` is a recognized property type

The generator SHALL recognize `encrypted` as a property type and SHALL expose it in the property-type enum. A field declared `type: encrypted` SHALL resolve through every type-keyed mapping without falling through to an unknown-type path, and SHALL pass the load-time property-type validation. The Aurora YAML JSON schema (`aurora-2.0.json`) SHALL accept `encrypted` in its property `type` enum.

#### Scenario: an encrypted field resolves every mapping

- **WHEN** a `*.aurora.yaml` declares a property with `type: encrypted`
- **THEN** the generator SHALL resolve a TypeScript type, a GraphQL scalar, a Swagger type, a DTO type, a Drizzle column, a dashboard column type, a quotation flag, an unaccent flag, a width classification, a mock value and a pick-model default for it
- **AND** no facet SHALL be left undefined

#### Scenario: the YAML schema accepts the type

- **WHEN** a `*.aurora.yaml` declaring `type: encrypted` is validated against the published `aurora-2.0.json`
- **THEN** validation SHALL succeed

### Requirement: `encrypted` maps to string shapes and a `text` column

An `encrypted` property SHALL map to TypeScript `string`, GraphQL `GraphQLString`, Swagger `String`, DTO `string` and dashboard column `STRING`, like `secret`. Its quotation flag SHALL be `true` and its unaccent flag SHALL be `false`. Its Drizzle column SHALL be `text`, regardless of any declared `maxLength` or `length`, because the stored ciphertext is several times longer than the plaintext: a 200-character plaintext yields roughly 655 characters with the 2048-bit key the framework generates.

#### Scenario: the column is unbounded text

- **WHEN** the generator emits the Drizzle schema for a property declared `type: encrypted` with `maxLength: 200`
- **THEN** the column SHALL be a `text` column
- **AND** it SHALL NOT be a `varchar` column of any length

#### Scenario: write inputs carry the field as a string

- **WHEN** the create and update inputs are emitted for an aggregate with an `encrypted` property
- **THEN** the field SHALL appear in both inputs as a string, exactly as a `secret` field would

### Requirement: the generated field-schema emits `type: 'encrypted'`

The generated `*.field-schema.ts` SHALL emit the `encrypted` property as a scalar entry whose `type` is the string `'encrypted'`, verbatim from the YAML. Its `nullable` and `maxLength` SHALL be emitted the same way a `secret` entry emits them, so the runtime length check applies to the plaintext.

#### Scenario: field-schema entry carries the encrypted type

- **WHEN** the generator emits the field schema for an aggregate declaring `type: encrypted`
- **THEN** the entry SHALL be `{ name: '<field>', type: 'encrypted', ... }`
- **AND** its `nullable` and `maxLength` SHALL match the YAML declaration

### Requirement: an encrypted value is stored as ciphertext and recoverable server-side

A value written to an `encrypted` property through a generated write path SHALL be persisted as ciphertext, never as the plaintext. Server-side code that reads the row through the repository, without the read-formatting pipeline, SHALL obtain that ciphertext and SHALL be able to recover the original plaintext with the framework's private-key decryption. Because encryption is non-deterministic, two writes of the same plaintext SHALL produce different stored values.

Decryption SHALL fail loudly on a value that is not valid ciphertext for the configured key pair. It SHALL NOT return a partial or empty plaintext.

#### Scenario: round trip through the repository

- **WHEN** a record is created with an `encrypted` field set to a known plaintext
- **AND** the stored column is read back through the repository
- **THEN** the stored value SHALL differ from the plaintext
- **AND** decrypting the stored value with the framework's private key SHALL return the original plaintext

#### Scenario: the same plaintext encrypts differently each time

- **WHEN** two records are created with the same plaintext in an `encrypted` field
- **THEN** their stored values SHALL differ

#### Scenario: tampered ciphertext does not decrypt

- **WHEN** a stored `encrypted` value is altered and then decrypted
- **THEN** decryption SHALL throw

### Requirement: an omitted encrypted field is left byte-identical on update

An update that does not carry an `encrypted` key SHALL leave the stored value byte-identical: it SHALL be neither cleared nor encrypted a second time. Encryption SHALL run once per write, only for a key present in the payload. A client never holds the plaintext or the ciphertext, because the value is masked on every read, so it cannot resend a stored ciphertext to be encrypted again.

#### Scenario: an update without the field keeps the stored value

- **GIVEN** a record whose `encrypted` field holds a stored ciphertext
- **WHEN** an update-by-id changes another field and omits the `encrypted` key
- **THEN** the stored ciphertext SHALL be byte-identical to its value before the update

#### Scenario: an update with the field re-encrypts the new plaintext once

- **WHEN** an update carries a new plaintext for the `encrypted` field
- **THEN** the stored value SHALL decrypt to that new plaintext
- **AND** it SHALL NOT decrypt to a ciphertext string

### Requirement: an encrypted value never appears on any read surface

An `encrypted` value SHALL be masked on every read, exactly like `secret` and `password`: absent from formatted responses, including nested relation reads; omitted from the generated GraphQL fragment and list columns; and rejected as a reference in a query statement. The detailed contracts are owned by `schema-pipeline`, `frontend-graphql-documents`, `frontend-module-generator` and `masked-property-query-guard`.

#### Scenario: a read returns no encrypted value

- **WHEN** any generated read operation returns a record with an `encrypted` property
- **THEN** the response SHALL NOT carry the ciphertext nor the plaintext for that property

### Requirement: the key-pair dependency is documented

The type's documentation SHALL state that encryption uses the same RSA key pair that signs OAuth tokens, and that rotating that pair makes every stored `encrypted` value unrecoverable. It SHALL contrast `encrypted` with `secret` (stored in clear) and `password` (one-way hash).

#### Scenario: the types reference explains the choice

- **WHEN** a developer reads the property-types reference of the schema skill
- **THEN** it SHALL list `encrypted` with its storage, read and recovery behavior next to `secret` and `password`
- **AND** it SHALL state the key-rotation limit
