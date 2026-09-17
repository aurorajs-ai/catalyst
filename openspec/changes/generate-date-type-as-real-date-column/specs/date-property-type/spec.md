## Purpose

Defines the end-to-end contract of the Aurora `date` property type: a calendar day with no instant
and no timezone, stored as a Postgres `date` column, carried on the wire as a bare `YYYY-MM-DD`, and
kept distinct from `dateTime` at every layer. Complements `datetime-property-type`, which owns the
same contract for the instant-bearing `dateTime`.

## ADDED Requirements

### Requirement: `date` maps to a Postgres `date` column

A property declared `type: date` SHALL be emitted as a Drizzle `date` column in string mode. It MUST
NOT be emitted as a `timestamp` column, with or without timezone. The column SHALL carry no
time-of-day and no timezone offset.

#### Scenario: The column builder emits a date column

- **WHEN** the generator emits the Drizzle column for a property of `type: date`
- **THEN** the emitted expression is a `date` column builder in string mode
- **AND** it contains no `timestamp` builder and no `withTimezone` option

#### Scenario: A regenerated module declares the date type

- **WHEN** a module that owns one or more `type: date` properties is regenerated
- **THEN** each of those properties declares a `date` column in the module's Drizzle schema file
- **AND** the module's Drizzle schema imports the `date` column builder

### Requirement: `date` and `dateTime` are distinct physical types

The generator SHALL emit a different physical column type for `date` than for `dateTime`. A
`dateTime` property SHALL keep emitting a timezone-bearing timestamp column; a `date` property SHALL
emit a `date` column. Two properties of these two types in the same aggregate MUST NOT collapse into
the same column type.

#### Scenario: The two types do not collapse

- **WHEN** an aggregate declares one `type: date` property and one `type: dateTime` property
- **THEN** the emitted schema declares a `date` column for the first and a timezone-bearing
  timestamp column for the second

#### Scenario: Audit fields are unaffected

- **WHEN** a module declaring `createdAt`, `updatedAt` and `deletedAt` as `type: dateTime` is
  regenerated
- **THEN** those three columns are still timezone-bearing timestamp columns

### Requirement: A `date` value is a bare calendar day on read and on write

A read of a `date` property SHALL return a bare `YYYY-MM-DD` string, and a write SHALL accept only
that shape. The value SHALL carry no time component that a consumer must strip. Consumers that
already demand `YYYY-MM-DD` — the biller calendar arithmetic among them — SHALL receive a value they
accept without any normalisation step in between.

#### Scenario: Reading a date property

- **WHEN** a client reads a property of `type: date`
- **THEN** the returned value matches `^\d{4}-\d{2}-\d{2}$`

#### Scenario: The biller calendar arithmetic accepts a stored deregistration date

- **WHEN** a billing run reads `biller/device.deregisteredAt` from storage and passes it to the
  calendar arithmetic
- **THEN** the value is accepted as a calendar date
- **AND** the run completes without raising "is not a calendar date in YYYY-MM-DD format"

### Requirement: A `date` write is validated as a real calendar day and persisted as written

A write to a `date` property SHALL be accepted only when it is a `YYYY-MM-DD` string that denotes a
calendar day that exists: month 01 to 12, day within that month's length, February 29 only in a
Gregorian leap year, and year 0001 or later. An accepted value SHALL reach the column exactly as the
client wrote it, and the validation MUST NOT interpret the value as an instant or apply any
timezone. A value that is not such a day MUST be rejected with the field name and the original
value, never replaced by a different day.

#### Scenario: A non-existent calendar day is rejected on write

- **WHEN** a client writes `2026-02-30` to a property of `type: date`
- **THEN** the write is rejected with `"2026-02-30" is not a valid date (expected YYYY-MM-DD)` for
  that field
- **AND** no other day, such as `2026-03-02`, is persisted in its place

#### Scenario: A valid calendar day is persisted exactly as written

- **WHEN** a client writes `2024-02-29` to a property of `type: date`
- **THEN** the value handed to persistence is `2024-02-29`, unchanged

#### Scenario: A datetime string is rejected on write

- **WHEN** a client writes `2026-09-16T22:30:00.000Z` to a property of `type: date`
- **THEN** the write is rejected as not a valid date

### Requirement: The wire contract and the generated types of `date` are unchanged

The change of physical column type SHALL NOT alter the GraphQL scalar, the generated TypeScript
type, the Swagger type, or the DTO type of a `date` property. An external GraphQL consumer SHALL
observe no schema change.

#### Scenario: GraphQL schema is unchanged

- **WHEN** the GraphQL schema is regenerated after the column type change
- **THEN** the scalar declared for every `date` property is the same one it declared before
- **AND** no `date` property appears as added, removed, or retyped in the schema diff

#### Scenario: Generated TypeScript is unchanged

- **WHEN** a module with `date` properties is regenerated
- **THEN** the TypeScript type of each `date` property in the generated model, DTO and Swagger
  metadata is the same one it had before

### Requirement: A custom-field value satellite stores its date value in a `date` column

The custom-field value satellite table emitted for an aggregate with custom fields SHALL declare its
date-typed value column as a Postgres `date` column. The emitted file SHALL import exactly the
column builders its rendered columns use, so the satellite schema compiles with no missing and no
unused column-builder import.

#### Scenario: The satellite declares a date column

- **WHEN** the custom-field value satellite schema is emitted for an aggregate with custom fields
- **THEN** its date-typed value column is declared as a `date` column

#### Scenario: The satellite's imports match its columns

- **WHEN** the custom-field value satellite schema is emitted
- **THEN** every column builder it references is imported
- **AND** it imports no column builder that none of its columns uses

### Requirement: The legacy timestamp-backed storage converts preserving the UTC calendar day

Existing columns that back a `date` property and were created as timezone-bearing timestamps SHALL
be converted to `date` by taking the calendar day in UTC. The conversion MUST NOT depend on the
Postgres session timezone, which is not pinned by this project's connection configuration and would
otherwise move a row recorded near local midnight to the neighbouring day. UTC is the frame in which
the frontend already reads these values, so every row keeps the day its users see today.

#### Scenario: A row recorded near midnight keeps its day

- **WHEN** the conversion is applied to a row whose stored instant is within an hour of UTC midnight
- **THEN** the resulting date is the UTC calendar day of that instant
- **AND** it does not shift by the session timezone of the connection that applied the conversion

#### Scenario: Every converted column reports the date type

- **WHEN** the conversion has been applied
- **THEN** every column backing a `type: date` property reports `date` as its data type in the
  database catalog
- **AND** no such column still reports a timestamp type
