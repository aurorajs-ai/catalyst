# drizzle-codegen-repository Specification

## Purpose

The `aurora-catalyst-cli` backend codegen emits a repository class that extends the F1 `DrizzleCatalystRepository`, the successor of the Sequelize repository template that extends `SequelizeCatalystRepository` and injects the model via `@InjectModel`. The emitted class is named `<Bc>Drizzle<Mod>Repository` and references no `@nestjs/sequelize` or Sequelize instance API. Because Drizzle has no instance-level `model.$add`/`model.$set` API, many-to-many link persistence — previously handled by those Sequelize hooks in `createdAggregateHook`/`updatedByIdAggregateHook` — is rewritten as explicit inserts/deletes against the pivot `pgTable`, running on the same transaction handle the write path already threads through `repositoryOptions`. Every application service that injects the module repository is emitted referencing `<Bc>Drizzle<Mod>Repository` instead of the Sequelize name, and the bounded-context seeder expresses idempotent upsert via the F1 engine's `repositoryOptions.conflictTarget`, replacing the Sequelize `bulkCreate` options `updateOnDuplicate`/`conflictAttributes`.

## Requirements

### Requirement: Emitted repository extends the Drizzle catalyst repository

The CLI SHALL emit a repository that extends the F1 `DrizzleCatalystRepository`, replacing the Sequelize repository that extends `SequelizeCatalystRepository` and uses `@InjectModel`. The emitted class MUST be named `<Bc>Drizzle<Mod>Repository` and MUST NOT reference `@nestjs/sequelize` or Sequelize instance APIs.

#### Scenario: The repository consumes the F1 engine

- **WHEN** the CLI generates a module repository
- **THEN** it extends `DrizzleCatalystRepository`, is named `<Bc>Drizzle<Mod>Repository`, and contains no `@InjectModel`/`model.$add`/`model.$set`

### Requirement: Many-to-many persistence via explicit pivot writes

The emitted repository SHALL persist many-to-many links via explicit writes to the pivot `pgTable`, replacing the Sequelize `model.$add`/`model.$set` hooks. The pivot writes MUST run on the same transaction handle the write path already threads through `repositoryOptions`.

#### Scenario: Creating an aggregate writes its pivot links

- **WHEN** an aggregate with a many-to-many relationship is created
- **THEN** the repository inserts the pivot rows via explicit writes to the pivot table within the create's transaction

#### Scenario: Updating an aggregate reconciles its pivot links

- **WHEN** an aggregate's many-to-many links are updated
- **THEN** the repository diffs and applies the added/removed pivot rows via explicit pivot-table writes (successor of `model.$set`)

### Requirement: Application services reference the Drizzle repository

The CLI SHALL emit every application service that injects the module repository referencing `<Bc>Drizzle<Mod>Repository`, replacing the `<Bc>Sequelize<Mod>Repository` references.

#### Scenario: A service injects the Drizzle repository

- **WHEN** an application service that depends on the module repository is emitted
- **THEN** it imports and injects `<Bc>Drizzle<Mod>Repository`

### Requirement: Seeder upsert uses the Drizzle conflict target

The emitted seeder SHALL express upsert via the F1 engine's `repositoryOptions.conflictTarget`, replacing the Sequelize `updateOnDuplicate`/`conflictAttributes` `bulkCreate` options.

#### Scenario: The seeder upserts by conflict target

- **WHEN** the bounded-context seeder is emitted
- **THEN** it expresses idempotent upsert via `conflictTarget` and emits no `updateOnDuplicate`/`conflictAttributes`
