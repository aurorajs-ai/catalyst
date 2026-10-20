# drizzle-codegen-schema Specification

## Purpose

The `aurora-catalyst-cli` backend codegen emits a Drizzle `pgTable` schema file per module, the successor of the Sequelize `*.model.ts` template (`@Table`/`@Column`/association decorators). A single column-builder covers every Aurora `PropertyType`, replacing the 23-key `SEQUELIZE_TYPES` map: date-typed timestamp columns use `mode: 'string'` because the catalyst repository stamps `createdAt`/`updatedAt` as ISO strings, and `encrypted`/`password` stay `text`/`varchar` columns whose runtime handlers (encryption, bcrypt hashing) are unchanged — only the column type changes. Denormalized `<field>Ids` relationships emit Postgres array columns, many-to-many relationships emit a dedicated pivot `pgTable` (successor of the Sequelize pivot model), and composite primary keys emit Drizzle's table-level `primaryKey({ columns })`. Table indexes emit via Drizzle `index()`/`uniqueIndex()` builders, replacing the `@Table` `indexes:` array produced by `indexesManager()`. Because Drizzle RQB v2 requires relations declared in a single `defineRelations` call, relations are not declared per-module alongside the `pgTable` — they are assembled centrally in one file per bounded context that imports every module's `pgTable`; regenerating a single module updates only that module's entry in the assembly, idempotently, leaving every other module's entry untouched.

## Requirements

### Requirement: Per-module pgTable schema emission

The CLI SHALL emit one Drizzle `pgTable` schema file per module under `infrastructure/drizzle/`, replacing the Sequelize `*.model.ts` template that emits `@Table`/`@Column`/association decorators. The emitted file MUST NOT reference `sequelize`, `DataTypes`, or any Sequelize decorator.

#### Scenario: A module emits a pgTable schema instead of a Sequelize model

- **WHEN** the CLI generates a backend module
- **THEN** it emits a `pgTable` schema file under `infrastructure/drizzle/` and no `@Table`/`@Column`/`DataTypes.*` output is produced

#### Scenario: The schema file preserves table naming

- **WHEN** a module's `pgTable` is emitted
- **THEN** the table name preserves the current snake_case `tableName` and freeze semantics the Sequelize model used

### Requirement: Column mapping for every PropertyType

The column builder SHALL map every Aurora `PropertyType` to a Drizzle `pgTable` column, replacing `SEQUELIZE_TYPES`. Date-typed timestamp columns MUST use `mode: 'string'` because the catalyst repository stamps timestamps as ISO strings; `encrypted` and `password` MUST stay text/varchar columns (their runtime handlers are unchanged).

#### Scenario: Every property type resolves to a Drizzle column

- **WHEN** a property of any supported type (id, varchar, char, text, int, bigint, smallint, decimal, float, boolean, date, dateTime, timestamp, enum, array, json, jsonb, blob, encrypted, password) is emitted
- **THEN** the column builder produces the corresponding Drizzle column with no Sequelize `DataTypes.*` string

#### Scenario: Timestamp columns use string mode

- **WHEN** a date-typed timestamp column is emitted
- **THEN** it is declared with `mode: 'string'` so it round-trips the ISO-string timestamps the catalyst repository writes

#### Scenario: Encrypted and password columns stay textual

- **WHEN** an `encrypted` or `password` property is emitted
- **THEN** the column is `text`/`varchar` respectively, and the encryption/hashing stays in the Aurora runtime type, not the column

### Requirement: Denormalized arrays, pivot tables, and composite primary keys

The schema emission SHALL emit denormalized `<field>Ids` columns as Postgres array columns when the relationship is denormalized, a dedicated pivot `pgTable` for each many-to-many relationship, and composite primary keys via Drizzle's `primaryKey({ columns })`.

#### Scenario: A denormalized relationship emits an array column

- **WHEN** a relationship marked denormalized is emitted
- **THEN** the schema declares a Postgres array column for its `<field>Ids`

#### Scenario: A many-to-many relationship emits a pivot table

- **WHEN** a many-to-many relationship is emitted
- **THEN** a dedicated pivot `pgTable` is emitted as the successor of the Sequelize pivot model

#### Scenario: A composite key emits a table-level primary key

- **WHEN** an aggregate declares a composite primary key
- **THEN** the schema declares it via Drizzle's table-level `primaryKey({ columns })`

### Requirement: Indexes emitted as Drizzle index builders

The CLI SHALL emit table indexes via Drizzle `index()`/`uniqueIndex()` builders, replacing the Sequelize `@Table` `indexes:` array produced by `indexesManager()`.

#### Scenario: A unique index emits uniqueIndex

- **WHEN** a property declares a unique index
- **THEN** the schema emits a Drizzle `uniqueIndex()` (not a `@Table` `indexes:` entry)

### Requirement: Centralized RQB v2 relations assembly per bounded context

The CLI SHALL assemble RQB v2 relations (`defineRelations`) in a single per-bounded-context file, because RQB v2 requires relations declared in one assembly. Regenerating one module MUST update only that module's entry in the assembly, idempotently, without rewriting the other modules' entries.

#### Scenario: Relations are assembled centrally

- **WHEN** modules of a bounded context are generated
- **THEN** their relations are declared in a single per-BC `defineRelations` assembly that imports every module's `pgTable`

#### Scenario: Regenerating one module updates its entry only

- **WHEN** a single module is regenerated
- **THEN** only that module's entry in the per-BC relations assembly is upserted, and the other modules' entries are left unchanged

#### Scenario: Regeneration is idempotent

- **WHEN** the same module is generated twice
- **THEN** the per-BC relations assembly is identical after the second run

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
