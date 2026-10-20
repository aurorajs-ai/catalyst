## ADDED Requirements

### Requirement: Foreign keys carry the declared referential actions

Wherever the schema emission declares a foreign key for a relationship (a many-to-one, or a one-to-one
with `field`, whose `avoidConstraint` is `false`), it SHALL pass the relationship's declared `onDelete`
and `onUpdate` as the foreign key's referential actions, translated to the database spelling
(`cascade` → `cascade`, `restrict` → `restrict`, `no-action` → `no action`, `set-null` → `set null`,
`set-default` → `set default`). Only the declared keys SHALL appear. When neither is declared, the
emitted foreign key SHALL be byte-identical to the output before this requirement. A self-referencing
foreign key SHALL carry the declared actions the same way. A relationship with `avoidConstraint: true`
SHALL emit no foreign key, whatever it declares. An action value outside the five SHALL fail the
generation naming the property, instead of emitting an invalid value.

#### Scenario: Both actions declared

- **GIVEN** a many-to-one property with `avoidConstraint: false`, `onDelete: cascade`,
  `onUpdate: cascade`
- **WHEN** its module's schema is generated
- **THEN** the column's foreign key SHALL declare `onDelete: 'cascade'` and `onUpdate: 'cascade'`

#### Scenario: Only one action declared

- **GIVEN** a many-to-one property with `avoidConstraint: false` and only `onDelete: set-null`
- **WHEN** its module's schema is generated
- **THEN** the foreign key SHALL declare `onDelete: 'set null'` and SHALL NOT mention `onUpdate`

#### Scenario: No action declared

- **GIVEN** a many-to-one property with `avoidConstraint: false` and neither key
- **WHEN** its module's schema is generated
- **THEN** the column line SHALL be identical to the one generated before this requirement

#### Scenario: Self-reference

- **GIVEN** a self-referencing many-to-one property with `avoidConstraint: false` and
  `onDelete: set-null`
- **WHEN** its module's schema is generated
- **THEN** the self-reference foreign key SHALL declare `onDelete: 'set null'`

#### Scenario: Constraint avoided

- **GIVEN** a many-to-one property with `avoidConstraint: true` and `onDelete: cascade`
- **WHEN** its module's schema is generated
- **THEN** the column SHALL carry no foreign key and no referential action

#### Scenario: Pivot columns

- **GIVEN** a many-to-many pivot whose two columns declare `avoidConstraint: false`,
  `onDelete: cascade`, `onUpdate: cascade`
- **WHEN** the pivot schema is generated
- **THEN** both columns SHALL carry a foreign key to their target table with both actions, and the
  composite primary key SHALL be unchanged

#### Scenario: Unknown value

- **GIVEN** a many-to-one property with `avoidConstraint: false` and `onDelete: delete`
- **WHEN** its module's schema is generated
- **THEN** the generation SHALL fail with an error naming the property and the five accepted values
