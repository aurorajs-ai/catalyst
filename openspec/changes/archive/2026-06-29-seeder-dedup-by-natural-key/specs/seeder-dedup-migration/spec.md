## ADDED Requirements

### Requirement: Backing UNIQUE indexes exist on the natural keys

The `iam/permission` and `iam/bounded-context` Sequelize models MUST carry a UNIQUE index on the natural-key column — `{ fields: ['name'], unique: true }` for permission and `{ fields: ['root'], unique: true }` for bounded context — sourced from `index: unique` in the corresponding `blueprint/iam/*.aurora.yaml` schema. These indexes are the precondition for `ON CONFLICT (col)` in the regenerated seeders; without them the seeder throws at application bootstrap.

#### Scenario: Permission name carries a unique index

- **WHEN** the `iam/permission` model is generated from `blueprint/iam/permission.aurora.yaml`
- **THEN** the model declares a UNIQUE index over `name` (`{ fields: ['name'], unique: true }`)
- **AND** the schema property `name` declares `index: unique`

#### Scenario: Bounded-context root carries a unique index

- **WHEN** the `iam/bounded-context` model is generated from `blueprint/iam/bounded-context.aurora.yaml`
- **THEN** the model declares a UNIQUE index over `root` (`{ fields: ['root'], unique: true }`)
- **AND** the schema property `root` declares `index: unique`

### Requirement: Environments with pre-existing duplicate rows are rebuilt clean

Any environment that already holds duplicate `iam_permission` rows (by `name`) or duplicate `iam_bounded_context` rows (by `root`) MUST be rebuilt from a clean database rather than migrated with a destructive dedup script. There is no production data, so a one-time destructive SQL migration is unnecessary; the root-cause fix (natural-key `conflictAttributes`, backing UNIQUE indexes, deterministic v5 ids) guarantees a fresh database stays duplicate-free, and dirty non-production environments are recreated from scratch.

#### Scenario: Fresh database boots clean with the regenerated seeders

- **WHEN** the application boots against a fresh database that has the UNIQUE indexes and runs the regenerated v5 seeders
- **THEN** no duplicate `name` (permission) or `root` (bounded-context) rows are produced
- **AND** no `ON CONFLICT` error is raised at `onApplicationBootstrap`

#### Scenario: Dirty non-production environment is recreated, not migrated

- **WHEN** an environment already contains duplicate `name`/`root` rows from the old `conflictAttributes: ['id']` behavior
- **THEN** that environment is rebuilt from a clean database (no destructive migration is run)
- **AND** the rebuilt database stays duplicate-free because the seeders dedup by natural key and the UNIQUE indexes back them

### Requirement: All generated bounded-context seeders are regenerated from the updated template

Every `@aurora-catalyst-generated` bounded-context seeder in `aurora-catalyst` (iam, o-auth, tools, hub, northwind, partner, dashboard, sap-integration, queue-manager) MUST be regenerated from the updated template so the deployed seeders use the natural-key `conflictAttributes`. The fix is global, not scoped to one bounded context.

#### Scenario: All nine seeders emit natural-key conflict attributes

- **WHEN** the bounded-context seeders are regenerated from the updated CLI template
- **THEN** each `*.seeder.ts` emits `conflictAttributes: ['name']` for permissions and `conflictAttributes: ['root']` for bounded contexts
- **AND** no regenerated seeder retains `conflictAttributes: ['id']`
