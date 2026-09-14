## ADDED Requirements

### Requirement: The canonical spelling of the flag is `readOnly`

The flag MUST be spelled `readOnly` — camelCase — in every layer it travels through: the Aurora YAML
property, the in-memory generator model, the emitted `*.field-schema.ts` entry, and the runtime
`FieldSchemaScalar` type. Every requirement of this capability SHALL be read with `readOnly` as the
canonical name; `readonly` is the DEPRECATED alias governed by the compatibility-window requirement
below and carries identical meaning while it is accepted.

The rename changes the NAME only. No requirement of this capability changes its meaning: the client
still neither instantiates nor modifies the property, the generator still emits nothing for it on
the form, the read surfaces and the persistence column are still untouched, the internal service
payload type is still emitted, and the write pipeline still rejects the key with a `400`.

The spelling is normative for three verifiable reasons. The official grammar `aurora-2.0.json` is a
JSON Schema, and JSON Schema — like OpenAPI and the DOM — spells the keyword `readOnly`. Every other
multi-word key in the Aurora grammar is camelCase (`maxLength`, `autoIncrement`, `defaultValue`,
`primaryKey`, `indexName`, `enumOptions`). And `readonly` collides with the TypeScript modifier, so
in the generator's own source the modifier drowns the handful of real flag accesses, which is how a
reader mistakes one for the other.

#### Scenario: A schema declaring the canonical spelling is honored

- **WHEN** a `*.aurora.yaml` property declares `readOnly: true`
- **THEN** the generator SHALL apply every requirement of this capability to that property

#### Scenario: The emitted field-schema entry uses the canonical spelling

- **WHEN** the field schema is emitted for a property declaring the canonical spelling
- **THEN** the emitted entry SHALL declare `readOnly: true`

#### Scenario: The runtime type declares the canonical spelling

- **WHEN** a `FieldSchemaScalar` entry declares `readOnly: true`
- **THEN** it SHALL type-check without a cast, and the write pipeline SHALL reject a payload carrying that key

### Requirement: The deprecated `readonly` spelling stays accepted in BOTH layers during the compatibility window

The old spelling MUST keep working, unchanged in effect, in the TWO layers it reaches, for the whole
duration of the compatibility window. Accepting it in the schema loader alone is NOT sufficient and
MUST NOT be implemented that way: the key travels past the YAML into every generated
`*.field-schema.ts`, and the runtime write pipeline reads it back from there. A runtime that read
only the canonical spelling would leave every project that upgrades the package without regenerating
carrying the old key in its schema files, and the write guard would STOP FIRING WITH NO ERROR — the
property would silently become writable. That is a silent loss of a write guard and it is the
failure this requirement exists to prevent.

- **Authoring layer.** The schema loader SHALL accept a property declaring the deprecated spelling,
  normalize it to the canonical one in the in-memory model, and emit exactly ONE deprecation warning
  naming the schema file, the property and the remedy. Downstream of the loader nothing SHALL read
  the deprecated name.
- **Runtime layer.** The scalar entry type SHALL declare BOTH keys, the deprecated one marked as
  such, and the write pipeline SHALL use the effective value: the canonical key when only it is
  present, the deprecated key when only it is present, and — when BOTH are present and disagree —
  the STRICTER value (`true` if EITHER spelling says `true`), never the canonical spelling
  unconditionally (a `readOnly: false` + `readonly: true` entry MUST NOT resolve to writable). The
  first use of the deprecated key alone for a given field path SHALL emit one deduplicated warning;
  a disagreement between the two spellings SHALL ALSO emit its own deduplicated warning naming the
  resolved value; repeated writes SHALL NOT re-emit either warning.
- **Rejecting the deprecated key is forbidden while the window is open.** The "reject, never discard
  in silence" rule of this capability governs CLIENT PAYLOADS. A schema authored or generated before
  the rename is not a client payload, and failing it would break every un-regenerated consumer at
  boot instead of warning them.
- **Both spellings on one property is an error.** A property declaring both SHALL fail at schema
  load time naming the file and the property, because choosing a winner would silently change the
  declared contract.

The window SHALL close on the next MAJOR of both artifacts — the runtime package and the CLI — and
never on a minor or a patch. Its closing date SHALL be recorded in the write-pipeline documentation,
in the Aurora schema authoring reference and in the official grammar's key description, so a reader
finds it without reading a changelog.

#### Scenario: A schema declaring the deprecated spelling still generates the same output

- **WHEN** a `*.aurora.yaml` property declares `readonly: true`
- **THEN** the generated artifacts SHALL be identical to those generated from the canonical spelling, except for the emitted entry key, which SHALL be the canonical one
- **AND** exactly one deprecation warning SHALL name the schema file and the property

#### Scenario: An un-regenerated field schema keeps its write guard

- **WHEN** the write pipeline processes a payload carrying a key whose field-schema entry declares the DEPRECATED `readonly: true` and no canonical key
- **THEN** the write SHALL be rejected with a `400 BadRequest` naming that field, exactly as for the canonical key
- **AND** one deduplicated warning SHALL name that field as using a deprecated key

#### Scenario: The deprecation warning does not repeat per write

- **WHEN** the same deprecated entry is processed on many consecutive writes
- **THEN** the warning SHALL be emitted once for that field path, not once per write

#### Scenario: A schema declaring both spellings on one property fails to load

- **WHEN** `catalyst generate` loads a schema whose property declares both `readOnly` and `readonly`
- **THEN** the run SHALL fail with an error naming the schema file and the property
- **AND** no file SHALL be written

#### Scenario: Both spellings present and disagreeing fail closed

- **WHEN** the write pipeline processes an entry declaring `readOnly: false` and the deprecated `readonly: true`
- **THEN** the effective value SHALL be `true`
- **AND** one deduplicated warning SHALL name the field path and the resolved value

#### Scenario: A schema declaring neither spelling is unaffected

- **WHEN** a property declares neither key
- **THEN** every generated artifact and every runtime behavior SHALL be exactly as before this change

## MODIFIED Requirements

### Requirement: The generated field schema declares `readonly: true` for a readonly property

The generator MUST emit `readOnly: true` on the generated `*.field-schema.ts` entry of every
property declaring the flag in the YAML — under either spelling, since the loader normalizes the
deprecated one — alongside the entry's existing canonical keys (`name`, `type`, `nullable`,
`maxLength`, `enumOptions`, `decimals`, `rules`). The key SHALL be emitted ONLY when the flag is
present and `true`; a property without the flag SHALL keep its entry exactly as it is emitted today,
with no `readOnly` key at all. The generator SHALL NEVER emit the deprecated `readonly` key: newly
generated code uses the canonical spelling only, and the deprecated key survives solely in files
generated before the rename.

The field schema is the declaration the backend reads on EVERY write (`@ApplySchema` / `@Sanitize` →
`sanitizeRecord`), so emitting the flag there is what turns a compile-time intent into a runtime
rule. Emission SHALL apply to scalar entries only: a `relation` entry never carries the flag, because
relationship membership is governed by its own mechanisms (the write-key sibling entry and its
`rules`).

#### Scenario: Readonly scalar property emits the key in its field-schema entry

- **WHEN** the field schema is emitted for a property declaring `{ name: 'status', type: 'enum', nullable: false, readOnly: true }`
- **THEN** the emitted entry SHALL declare `readOnly: true` in addition to its `name`, `type`, `nullable` and `enumOptions` keys

#### Scenario: The deprecated spelling in the YAML still emits the canonical key

- **WHEN** the field schema is emitted for a property declaring the deprecated `readonly: true` in its YAML
- **THEN** the emitted entry SHALL declare `readOnly: true`, never `readonly: true`

#### Scenario: Non-readonly property emits no readonly key

- **WHEN** the field schema is emitted for a property that does not declare the flag
- **THEN** the emitted entry SHALL NOT contain a `readOnly` key and SHALL NOT contain a `readonly` key

#### Scenario: Relation entries never carry the flag

- **WHEN** the field schema is emitted for an aggregate whose readonly property also declares a `relationship` block
- **THEN** the additional `relation` entry SHALL NOT declare `readOnly`, while the scalar FK entry SHALL declare it
