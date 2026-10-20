## MODIFIED Requirements

### Requirement: Typed vocabulary

Every field declaration SHALL carry a value type: `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` or
`BOOLEAN`, and MAY carry `isLine` (default `false`; see "Line fields are evaluated per position"). A
`BOOLEAN` field's resolver SHALL return `true`, `false` or `null` when the item has no value; a
`BOOLEAN` line field returns one of those per position. Every action declaration MAY carry parameters,
each with a code unique within the action, a label, a type (`TEXT`, `MULTILINE_TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE`
or `EMAIL_LIST`) and a required flag; `BOOLEAN` SHALL NOT be a parameter type. A `MULTILINE_TEXT`
parameter is a text whose line breaks are part of the value; `MULTILINE_TEXT` SHALL be a parameter
type only and SHALL NOT be a field value type. A field or parameter of
type `OPTIONS` or `REFERENCE` SHALL declare an options resolver that returns `{ code, label }` pairs
for a search text or for a list of codes; any other type, `BOOLEAN` included, SHALL NOT declare one.
Values and parameters SHALL store codes, never foreign aggregate ids. A declaration that breaks any of
these SHALL fail the boot naming the entity and the offending entry before any write, through the
registration port (per HR-BRIDGES-003).

#### Scenario: Typed declaration accepted

- **WHEN** a consumer registers field `STATE` of type `OPTIONS` with a resolver and action `HOLD`
  with the required `NUMBER` parameter `days`
- **THEN** the boot succeeds and the catalog exposes `STATE` as `OPTIONS` and `HOLD` with its
  parameter `days`

#### Scenario: BOOLEAN field declaration accepted

- **WHEN** a consumer registers field `IS_URGENT` of type `BOOLEAN` without an options resolver
- **THEN** the boot succeeds and the catalog exposes `IS_URGENT` as `BOOLEAN`

#### Scenario: BOOLEAN field with an options resolver fails the boot

- **WHEN** a consumer registers field `IS_URGENT` of type `BOOLEAN` with an options resolver
- **THEN** registration throws naming the entity and the field, and writes nothing

#### Scenario: BOOLEAN parameter fails the boot

- **WHEN** an action declares a parameter of type `BOOLEAN`
- **THEN** registration throws naming the entity, the action and the parameter, and writes nothing

#### Scenario: Line field declaration accepted

- **WHEN** a consumer registers field `LOCATOR` of type `TEXT` with `isLine` true
- **THEN** the boot succeeds and the catalog exposes `LOCATOR` as a line field

#### Scenario: A field without isLine is not a line field

- **WHEN** a consumer registers field `CODE` of type `TEXT` without `isLine`
- **THEN** the catalog exposes `CODE` as not a line field

#### Scenario: Missing value type fails the boot

- **WHEN** a field declaration carries no value type
- **THEN** registration throws naming the entity and the field, and writes nothing

#### Scenario: Options type without resolver fails the boot

- **WHEN** a parameter of type `REFERENCE` declares no options resolver
- **THEN** registration throws naming the entity, the action and the parameter, and writes nothing

#### Scenario: Duplicated parameter code fails the boot

- **WHEN** an action declares parameter `days` twice
- **THEN** registration throws naming the entity, the action and `days`, and writes nothing

#### Scenario: MULTILINE_TEXT parameter declaration accepted

- **WHEN** an action declares the optional parameter `body` of type `MULTILINE_TEXT` without an options
  resolver
- **THEN** the boot succeeds and the catalog exposes `body` as a `MULTILINE_TEXT` parameter

#### Scenario: MULTILINE_TEXT field fails the boot

- **WHEN** a consumer registers a field of type `MULTILINE_TEXT`
- **THEN** registration throws naming the entity and the field, and writes nothing

#### Scenario: MULTILINE_TEXT parameter with an options resolver fails the boot

- **WHEN** an action declares a parameter of type `MULTILINE_TEXT` with an options resolver
- **THEN** registration throws naming the entity, the action and the parameter, and writes nothing
