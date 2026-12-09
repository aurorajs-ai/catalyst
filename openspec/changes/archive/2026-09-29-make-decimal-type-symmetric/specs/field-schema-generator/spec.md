## ADDED Requirements

### Requirement: A `decimal` precision above 15 fails fast at schema load time

A `decimal` field is exchanged as a JavaScript `number` on read and on write (see `schema-pipeline`),
and a `number` round-trips at most 15 significant digits exactly. The generator SHALL therefore
reject, at schema load time, any property with `type: decimal` whose `decimals: [precision, scale]`
declares a `precision` greater than 15 — including a property nested inside a many-to-many
relationship's `pivot.aggregateProperties`. The rejection MUST happen before any generator handler
writes a file, with the same timing as the load-time rejection of an unrecognized property type.

The error MUST be actionable: it MUST name the offending `<boundedContextName>/<moduleName>.<propertyName>`,
the declared precision, the maximum of 15, the reason (a JavaScript number round-trips at most 15
significant digits), and a remedy (declare a precision of at most 15).

A precision of exactly 15, and a `decimal` without `decimals`, SHALL load as they do today.

#### Scenario: A precision above 15 is rejected at load time with an actionable error

- **WHEN** a `*.aurora.yaml` declares a property with `type: decimal` and `decimals: [16, 14]`
- **THEN** loading the schema fails before any file is generated
- **AND** the error names the bounded-context/module/property path, the declared precision 16, the
  maximum of 15, the reason, and the remedy

#### Scenario: A precision of 15 loads

- **WHEN** a `*.aurora.yaml` declares a property with `type: decimal` and `decimals: [15, 2]`
- **THEN** the schema loads without error

#### Scenario: A precision above 15 inside a many-to-many pivot is also rejected

- **WHEN** a many-to-many relationship's `pivot.aggregateProperties` contains a `decimal` property
  with `decimals: [16, 2]`
- **THEN** loading the schema fails with the same actionable error, scoped to the pivot's own bounded
  context and module name

#### Scenario: No schema in the repository declares a precision above 15

- **WHEN** every `blueprint/**/*.aurora.yaml` in the repository is loaded (as every `catalyst generate`
  run does while it discovers cross-BC relations)
- **THEN** none of them is rejected by this gate — `latitude` is declared `decimals: [9, 7]` and
  `longitude` `decimals: [10, 7]` wherever they appear, `business-partner-portal/partner-address`
  included
