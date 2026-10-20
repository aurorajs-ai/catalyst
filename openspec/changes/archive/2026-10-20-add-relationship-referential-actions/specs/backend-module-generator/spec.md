## ADDED Requirements

### Requirement: A many-to-one relationship can declare referential actions

The module YAML SHALL accept two optional keys inside the `relationship` block of a `many-to-one`
property (including the columns of a pivot): `onDelete` and `onUpdate`. Each takes exactly one of
`cascade`, `restrict`, `no-action`, `set-null`, `set-default`. The keys SHALL take effect only when
the same relationship declares `avoidConstraint: false`; with `avoidConstraint: true` they declare
nothing. The generator SHALL NOT infer either key from any other key, from the relationship being a
pivot column, or from another module's declaration (the YAML declares; the framework never infers).

Both keys SHALL be part of `aurora-2.0.json` in the `aurora-json-schema` repository as a
backward-compatible addition to `relationshipDefinition`, each with a `description` stating the five
values, that they apply only when `avoidConstraint` is `false`, and that absence means the database
default (`NO ACTION`); with a positive fixture using them and a negative fixture with a value outside
the five.

The Sheets sync SHALL treat both keys as owned by the YAML: no sheet column carries them, a `diff`
SHALL NOT report them as a difference, and a pull SHALL leave them as the YAML declares them.

#### Scenario: The grammar accepts the five values

- **WHEN** a YAML declares `relationship.onDelete: cascade` and `relationship.onUpdate: set-null` on a
  many-to-one property
- **THEN** it SHALL validate against `aurora-2.0.json`

#### Scenario: The grammar rejects an unknown value

- **WHEN** a YAML declares `relationship.onDelete: delete`
- **THEN** it SHALL NOT validate against `aurora-2.0.json`

#### Scenario: A pivot declares nothing unless written

- **GIVEN** a many-to-many pivot whose columns declare `avoidConstraint: false` and no `onDelete`
- **WHEN** the pivot is generated
- **THEN** no referential action SHALL be emitted for its columns

#### Scenario: The Sheets diff is blind to the keys

- **GIVEN** a YAML property whose relationship declares `onDelete: cascade` and the same property
  read from the sheet without it
- **WHEN** `catalyst sheets diff` compares them
- **THEN** it SHALL report no difference for that property
