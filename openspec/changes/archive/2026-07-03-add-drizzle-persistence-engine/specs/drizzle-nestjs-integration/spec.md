## ADDED Requirements

### Requirement: DrizzleConfigModule builds the pool and instance

The engine SHALL provide a `DrizzleConfigModule` with a `useFactory` that builds the `pg.Pool` and the Drizzle instance, exposed through an injectable token — mirroring the existing `SequelizeConfigModule.forRootAsync` pattern. No community wrapper is used.

#### Scenario: The Drizzle instance is injectable via a token

- **WHEN** a repository or provider injects the Drizzle token
- **THEN** it receives the Drizzle instance built by the factory over the configured `pg.Pool`, using the same config source (`ConfigService`) the Sequelize module uses

#### Scenario: The module reads database config from ConfigService

- **WHEN** the module boots
- **THEN** the factory reads host/port/user/password/database from `ConfigService` (the same env keys as the Sequelize config) to build the pool

### Requirement: Transaction handle threads through repositoryOptions

A Drizzle transaction handle SHALL travel through `repositoryOptions` as the connection the repository methods run on, so the callback-scoped `db.transaction(async tx => …)` model is threaded without changing the `IRepository` public surface.

#### Scenario: Repository methods run on the supplied transaction

- **WHEN** a caller opens a transaction and passes the `tx` handle via `repositoryOptions`
- **THEN** the repository methods execute against `tx` instead of the base connection, and omitting it runs against the base connection

### Requirement: Criteria DI binding available but not activated in F1

The engine SHALL make an `ICriteria` to Drizzle-criteria binding available (mirroring the `criteria-config.module.ts` swap point), but MUST NOT activate it in F1. The active binding stays `ICriteria` to `SequelizeCriteria` until a later phase switches consumers.

#### Scenario: The binding is not switched in F1

- **WHEN** F1 lands
- **THEN** the consumer's active `ICriteria` binding still resolves to `SequelizeCriteria`, and the Drizzle criteria binding exists as the documented swap point for F2+
