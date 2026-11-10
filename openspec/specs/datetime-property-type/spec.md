# datetime-property-type Specification

## Purpose

Defines the canonical type mappings, control value types, timezone behavior, width classification, mock output, and form widget dispatch for the `dateTime` property type; and remodels the `timestamp` type as a numeric epoch.

## Requirements

### Requirement: `dateTime` is a recognized property type

The generator SHALL recognize `dateTime` as a member of the `PropertyType` union and SHALL expose it as `DATE_TIME: 'dateTime'` in the `PROPERTY_TYPE` enum. A field declared `type: dateTime` SHALL be processed by every type-keyed mapping without falling through to an unhandled-type path.

#### Scenario: dateTime field resolves all mappings

- **WHEN** a `*.module.yaml` declares a property with `type: dateTime`
- **THEN** the generator SHALL resolve a TypeScript type, a GraphQL scalar, a Sequelize type, a Swagger type, a DTO type, a dashboard column type, a quotation flag, an unaccent flag, a width classification, a pick-model default, a control value type, and a form widget for it
- **AND** no facet SHALL be left undefined or routed through an unknown-type default

### Requirement: `dateTime` maps to an ISO datetime string end-to-end

A `dateTime` property SHALL map to TypeScript `string` (both `JAVASCRIPT_TYPES` and `JAVASCRIPT_MODEL_TYPES`), GraphQL scalar `GraphQLISODateTime`, Sequelize `DataTypes.DATE`, Swagger `String`, DTO `string`, and dashboard column `DATE`. Its `QUOTATION_TYPES` value SHALL be `true` and its `UNACCENT_MAP` value SHALL be `false`.

#### Scenario: Backend mappings for dateTime

- **WHEN** the generator emits backend artifacts for a `dateTime` property
- **THEN** the entity/model TypeScript type SHALL be `string`
- **AND** the GraphQL scalar SHALL be `GraphQLISODateTime`
- **AND** the Sequelize column SHALL be `DataTypes.DATE`
- **AND** the DTO type SHALL be `string` and the Swagger type SHALL be `String`

#### Scenario: dateTime wire format matches existing timestamp wire format

- **WHEN** a field previously typed `timestamp` is retyped to `dateTime`
- **THEN** the GraphQL on-the-wire representation SHALL remain an ISO datetime string
- **AND** external GraphQL consumers SHALL observe no change in the serialized value

### Requirement: `dateTime` control value type and pick-model default

A `dateTime` property SHALL produce a control value type of `string | null` and a pick-model default of `null`.

#### Scenario: Form control typing for dateTime

- **WHEN** the generator computes the control value type for a `dateTime` property
- **THEN** it SHALL be `string | null`
- **AND** the pick-model default value SHALL be `null`

### Requirement: `dateTime` is timezone-aware

The `isTimezone` predicate SHALL return `true` for a `dateTime` property whose `applyTimezone` is not `false`, and SHALL return `false` when `applyTimezone === false`.

#### Scenario: dateTime is timezone-aware by default

- **WHEN** `isTimezone` is evaluated for a `dateTime` property without `applyTimezone: false`
- **THEN** it SHALL return `true`

#### Scenario: dateTime honors applyTimezone override

- **WHEN** `isTimezone` is evaluated for a `dateTime` property with `applyTimezone: false`
- **THEN** it SHALL return `false`

### Requirement: `dateTime` width classification matches date fields

A `dateTime` property SHALL be classified in the same width group as `date` across the column-width helper, the property-width helper, and `calculateFormGroupCol`.

#### Scenario: dateTime column and form widths

- **WHEN** the generator computes column width and form-group span for a `dateTime` property
- **THEN** the results SHALL match those produced for a `date` property

### Requirement: `dateTime` mock values are ISO datetime strings

The mocker SHALL produce an ISO datetime string for a `dateTime` property in both `mockRandom` and `mockFixed`.

#### Scenario: Random dateTime mock

- **WHEN** `mockRandom` is invoked for a `dateTime` property
- **THEN** it SHALL return an ISO datetime string

#### Scenario: Fixed dateTime mock

- **WHEN** `mockFixed` is invoked for a `dateTime` property
- **THEN** it SHALL return a deterministic ISO datetime string

### Requirement: `dateTime` dispatches to a date+time form widget

The `form-body.eta` widget dispatch SHALL route a `dateTime` property to a new `datetime-field` partial that renders a date-and-time-capable control bound to a `string | null` signal form field. The `date` type SHALL continue to route to the date-only `date-field` partial.

#### Scenario: dateTime routes to datetime-field

- **WHEN** `form-body.eta` dispatches a property with `type: dateTime`
- **THEN** it SHALL include the `datetime-field` partial
- **AND** the rendered control SHALL be bound to the property's `string | null` signal form field

#### Scenario: date still routes to date-field

- **WHEN** `form-body.eta` dispatches a property with `type: date`
- **THEN** it SHALL include the date-only `date-field` partial

### Requirement: `timestamp` is re-modeled as a numeric epoch

A property declared `type: timestamp` SHALL map to TypeScript `number` (both `JAVASCRIPT_TYPES` and `JAVASCRIPT_MODEL_TYPES`), Sequelize `DataTypes.BIGINT`, Swagger `Number`, and DTO `number`. Its GraphQL scalar SHALL remain `GraphQLTimestamp`. Its `QUOTATION_TYPES` value SHALL be `false`. Its control value type SHALL be `number | null`. The mocker SHALL produce an epoch number for it, and its width classification SHALL be in the numeric group. The name-based `TIMESTAMP_FIELDS` audit-field exclusion list SHALL be unchanged.

#### Scenario: Backend mappings for re-modeled timestamp

- **WHEN** the generator emits backend artifacts for a `timestamp` property
- **THEN** the entity/model TypeScript type SHALL be `number`
- **AND** the Sequelize column SHALL be `DataTypes.BIGINT`
- **AND** the DTO type SHALL be `number` and the Swagger type SHALL be `Number`
- **AND** the GraphQL scalar SHALL remain `GraphQLTimestamp`

#### Scenario: Form control typing for timestamp

- **WHEN** the generator computes the control value type for a `timestamp` property
- **THEN** it SHALL be `number | null`

#### Scenario: timestamp mock is an epoch number

- **WHEN** `mockRandom` or `mockFixed` is invoked for a `timestamp` property
- **THEN** it SHALL return an epoch number, not a date string

#### Scenario: timestamp no longer timezone-aware

- **WHEN** `isTimezone` is evaluated for a `timestamp` property
- **THEN** it SHALL return `false`
