## ADDED Requirements

### Requirement: New AST anchor replaces the SequelizeModule.forFeature matcher

The code-writer SHALL locate the module's schema registration point via a stably-named exported schema anchor, replacing `getModelArrayArgument()`'s literal `SequelizeModule.forFeature` call-expression matcher. The re-targeted code-writer MUST NOT throw when the anchor is absent for the first module of a bounded context.

#### Scenario: Model registration targets the exported schema anchor

- **WHEN** the code-writer registers a module's table/relations
- **THEN** it upserts the entry into the stably-named exported schema anchor, not into a `SequelizeModule.forFeature` argument

#### Scenario: The first module of a bounded context does not throw

- **WHEN** the code-writer registers the first module of a bounded context
- **THEN** it does not throw the `SequelizeModule.forFeature is not defined` error; the anchor is present (emitted by the BC template) or created

### Requirement: The @api module template wires Drizzle

The CLI SHALL emit the bounded-context `@api` module wiring the Drizzle engine (F1 connection token / schema registration) instead of `SequelizeModule.forFeature`. The emitted module MUST be the canonical generated module (no shadow module) per HR-MODULES-001.

#### Scenario: The BC module drops SequelizeModule.forFeature

- **WHEN** the bounded-context `@api` module is emitted
- **THEN** it wires the Drizzle engine and contains no `SequelizeModule.forFeature`

### Requirement: Bounded-context references use Drizzle repository naming

The code-writer SHALL emit the bounded-context repository references (`generateBackAppBoundedContextReferences`) and the module barrel using the `<Bc>Drizzle<Mod>Repository` name, replacing the hardcoded `<Bc>Sequelize<Mod>Repository`.

#### Scenario: The BC references and barrel export the Drizzle repository

- **WHEN** the bounded-context references and the module barrel are emitted
- **THEN** they export/reference `<Bc>Drizzle<Mod>Repository` and no `<Bc>Sequelize<Mod>Repository`
