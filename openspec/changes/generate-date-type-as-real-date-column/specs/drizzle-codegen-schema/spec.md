## MODIFIED Requirements

### Requirement: Column mapping for every PropertyType

The column builder SHALL map every Aurora `PropertyType` to a Drizzle `pgTable` column, replacing `SEQUELIZE_TYPES`. A `date` property MUST map to a Postgres `date` column — a calendar day, never an instant — and only the instant-bearing types (`dateTime`, and `timestamp` where it still applies) MUST map to a `timestamp` column; those timestamp columns MUST use `mode: 'string'` because the catalyst repository stamps timestamps as ISO strings. `encrypted` and `password` MUST stay text/varchar columns (their runtime handlers are unchanged). The full contract of the `date` type lives in the `date-property-type` capability.

#### Scenario: Every property type resolves to a Drizzle column

- **WHEN** a property of any supported type (id, varchar, char, text, int, bigint, smallint, decimal, float, boolean, date, dateTime, timestamp, enum, array, json, jsonb, blob, encrypted, password) is emitted
- **THEN** the column builder produces the corresponding Drizzle column with no Sequelize `DataTypes.*` string

#### Scenario: Timestamp columns use string mode

- **WHEN** an instant-bearing column (a `dateTime` property) is emitted
- **THEN** it is declared with `mode: 'string'` so it round-trips the ISO-string timestamps the catalyst repository writes

#### Scenario: A date property emits a date column, not a timestamp column

- **WHEN** a property of `type: date` is emitted
- **THEN** it is declared as a Postgres `date` column
- **AND** the emitted expression carries no timezone option and no `timestamp` builder

#### Scenario: Encrypted and password columns stay textual

- **WHEN** an `encrypted` or `password` property is emitted
- **THEN** the column is `text`/`varchar` respectively, and the encryption/hashing stays in the Aurora runtime type, not the column
