## ADDED Requirements

### Requirement: `encrypted` type handler — encrypted at rest, masked on read

The `typeHandlers` registry SHALL expose an `encrypted` entry for fields that must be stored as ciphertext, recoverable in clear only by server-side code, and never returned on a read.

`validate` SHALL mirror the `secret` handler: passthrough when `nullable` and the value is `null` or `undefined`; a non-string value throws; a value longer than `maxLength` throws; an OPTIONAL `rules.minLength` applies, with no implicit floor. Every length check SHALL apply to the plaintext, because `validate` runs before `sanitize`.

`sanitize` SHALL replace a string value with its encryption under the framework's public key. A `null` or `undefined` value SHALL pass through untouched, so a nullable column can still be cleared. The pipeline invokes `sanitize` only for a key present in the payload, and normalizes a nullable `''` to `null` before `validate`; the handler relies on both and SHALL NOT duplicate them.

`format()` SHALL return `undefined` unconditionally, for any input, identical to `password` and `secret`.

`encrypted` SHALL be a member of the masked property types, so the masked-property query guard applies to it without per-aggregate wiring.

#### Scenario: validate enforces maxLength on the plaintext

- **WHEN** `validate` receives a 201-character string with `maxLength: 200`
- **THEN** it SHALL throw an error mentioning `max length is 200`

#### Scenario: validate has no implicit minimum

- **WHEN** `validate` receives `'ab'` with no `rules.minLength`
- **THEN** it SHALL NOT throw

#### Scenario: validate rejects a non-string

- **WHEN** `validate` receives a number on a non-nullable field
- **THEN** it SHALL throw an error mentioning `expected string`

#### Scenario: sanitize encrypts a string

- **WHEN** `sanitizeRecord` processes `{ mailboxPassword: 'plain-value' }` against a schema declaring `{ name: 'mailboxPassword', type: 'encrypted' }`
- **THEN** the result's `mailboxPassword` SHALL NOT equal `'plain-value'`
- **AND** decrypting it with the framework's private key SHALL return `'plain-value'`

#### Scenario: sanitize leaves null untouched

- **WHEN** `sanitizeRecord` processes `{ mailboxPassword: null }` against a nullable `encrypted` entry
- **THEN** the result's `mailboxPassword` SHALL be `null`

#### Scenario: an absent key is not encrypted

- **WHEN** `sanitizeRecord` processes a payload that does not contain the `encrypted` key
- **THEN** the result SHALL NOT contain that key

#### Scenario: format masks an encrypted field, including through a relation

- **WHEN** `formatRecord` processes a record, or a relation-nested record, carrying an `encrypted` field
- **THEN** that field SHALL be `undefined` in the result and every other field SHALL be unchanged
