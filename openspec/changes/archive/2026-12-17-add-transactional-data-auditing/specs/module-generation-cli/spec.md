# Spec Delta

## ADDED Requirements

### Requirement: The module schema declares auditing in an `auditing` block

A module definition and a pivot definition SHALL accept an optional `auditing` block with `isActive` (boolean, required inside the block), `excludedFields` and `maskedFields` (lists of property names, default empty). An absent block SHALL mean the module is not audited. `isActive: false` SHALL generate the same output as an absent block.

#### Scenario: A module declares auditing with field lists

- **GIVEN** a module YAML with `auditing: { isActive: true, excludedFields: [diagnosis], maskedFields: [cardNumber] }`
- **WHEN** `catalyst generate back module` runs for it
- **THEN** generation succeeds and the module is generated as audited with those lists

#### Scenario: A pivot declares auditing

- **GIVEN** a many-to-many property whose `pivot` declares `auditing: { isActive: true }`
- **WHEN** the owning module is generated
- **THEN** the pivot module is generated as audited

#### Scenario: No block means no auditing

- **GIVEN** a module YAML without an `auditing` key
- **WHEN** it is generated
- **THEN** the output is byte-identical to the same module declaring `auditing: { isActive: false }`

### Requirement: The legacy `hasAuditing` key is rejected

Loading a module or pivot definition that declares `hasAuditing` SHALL fail before any file is written, with a message naming the file, the module and the replacement shape `auditing: { isActive: <boolean> }`.

#### Scenario: A legacy module is generated

- **GIVEN** a module YAML declaring `hasAuditing: true`
- **WHEN** `catalyst generate` loads it
- **THEN** the command fails naming the YAML path, the module and `auditing: { isActive: true }`
- **AND** no file is written

#### Scenario: A legacy pivot is generated

- **GIVEN** a pivot definition declaring `hasAuditing: false`
- **WHEN** the owning module is loaded
- **THEN** the load fails naming the pivot and the replacement shape

### Requirement: The auditing field lists name existing column properties

Every entry of `excludedFields` and `maskedFields` SHALL name a property of the same definition's `aggregateProperties` that maps to a column (not a `relationship` navigation property). A property SHALL NOT appear in both lists. A violation SHALL fail the load naming the module, the list and the offending entry.

#### Scenario: An unknown field is listed

- **GIVEN** `auditing: { isActive: true, maskedFields: [cardNumbr] }` and no property `cardNumbr`
- **WHEN** the module is loaded
- **THEN** the load fails naming `maskedFields` and `cardNumbr`

#### Scenario: A navigation property is listed

- **GIVEN** `excludedFields: [permissions]` where `permissions` is a `relationship` property
- **WHEN** the module is loaded
- **THEN** the load fails stating that `permissions` has no column

#### Scenario: A field is both excluded and masked

- **GIVEN** `excludedFields: [notes]` and `maskedFields: [notes]`
- **WHEN** the module is loaded
- **THEN** the load fails naming `notes` and both lists

#### Scenario: The block is malformed

- **GIVEN** `auditing: { isActive: 'yes' }` or a non-list `maskedFields`
- **WHEN** the module is loaded
- **THEN** the load fails naming the offending key and its expected type

### Requirement: The official grammar describes the `auditing` block in a new major version

The JSON schema published for module YAMLs SHALL gain a new major version that declares the `auditing` block on modules and pivots and no longer declares `hasAuditing`, while previous versions stay published unchanged.

#### Scenario: A migrated YAML validates against the new version

- **GIVEN** a module YAML declaring the `auditing` block and no `hasAuditing`
- **WHEN** it is validated against the new major version
- **THEN** validation passes

#### Scenario: A legacy YAML fails the new version

- **GIVEN** a module YAML declaring `hasAuditing: true`
- **WHEN** it is validated against the new major version
- **THEN** validation reports `hasAuditing` as not allowed

### Requirement: Sheets sync carries the auditing block

`catalyst sheets push` and `pull` SHALL map the module and pivot `auditing.isActive` flag to the sheet's auditing column, and a `pull` SHALL keep the `excludedFields` and `maskedFields` already present in the YAML, since the sheet has no column for them.

#### Scenario: Pull keeps the field lists

- **GIVEN** a YAML with `auditing: { isActive: true, maskedFields: [cardNumber] }`
- **WHEN** `catalyst sheets pull` rewrites it from a sheet whose auditing cell is checked
- **THEN** the YAML still declares `isActive: true` and `maskedFields: [cardNumber]`
