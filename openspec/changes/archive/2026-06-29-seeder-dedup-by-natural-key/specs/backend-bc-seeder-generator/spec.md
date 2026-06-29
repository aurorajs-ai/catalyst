## ADDED Requirements

### Requirement: Generated seeder deduplicates permissions by natural key `name`

The generated bounded-context seeder MUST call `permissionSeeder.seedAll(permissions, ...)` with `conflictAttributes: ['name']` and `updateOnDuplicate: ['boundedContextId']`. The `name` column MUST NOT appear in `updateOnDuplicate` because it is the conflict key. This ensures the upsert is idempotent against a volatile permission `id`: a regenerated seed with a new random `id` but the same `name` updates the existing row instead of inserting a duplicate.

#### Scenario: Seeder template renders permission dedup by name

- **WHEN** `aurora-catalyst-cli` renders `__bounded_context_name__.seeder.ts.eta` for any bounded context
- **THEN** the emitted `permissionSeeder.seedAll(...)` call uses `conflictAttributes: ['name']`
- **AND** its `updateOnDuplicate` is `['boundedContextId']`
- **AND** `name` is absent from `updateOnDuplicate`

#### Scenario: Regenerated seed with new permission id does not duplicate

- **WHEN** a permission row already exists in the database with `name: 'tools.access'` and some `id`
- **AND** the seeder runs again with a permission entry whose `name` is `'tools.access'` but a different `id`
- **THEN** the existing row is updated (conflict on `name`)
- **AND** no second row with `name: 'tools.access'` is inserted

### Requirement: Generated seeder deduplicates bounded contexts by natural key `root`

The generated bounded-context seeder MUST call `boundedContextSeeder.seedAll(boundedContexts, ...)` with `conflictAttributes: ['root']` and `updateOnDuplicate: ['name', 'sort', 'isActive']`. The `root` column MUST NOT appear in `updateOnDuplicate` because it is the conflict key.

#### Scenario: Seeder template renders bounded-context dedup by root

- **WHEN** `aurora-catalyst-cli` renders `__bounded_context_name__.seeder.ts.eta` for any bounded context
- **THEN** the emitted `boundedContextSeeder.seedAll(...)` call uses `conflictAttributes: ['root']`
- **AND** its `updateOnDuplicate` is `['name', 'sort', 'isActive']`
- **AND** `root` is absent from `updateOnDuplicate`

#### Scenario: Regenerated seed with new bounded-context id does not duplicate

- **WHEN** a bounded-context row already exists with `root: 'tools'` and some `id`
- **AND** the seeder runs again with a bounded-context entry whose `root` is `'tools'` but a different `id`
- **THEN** the existing row is updated (conflict on `root`)
- **AND** no second row with `root: 'tools'` is inserted

### Requirement: Generated seed emits deterministic v5 ids for the bounded context and its access permission

The generated seed file MUST emit the bounded-context `id` via `it.uuid('<bc>')` and the `<bc>.access` permission `id` via `it.uuid('<bc>.access')`, where `<bc>` is the kebab/camel bounded-context identifier consistent with the existing naming. Both MUST be deterministic UUID v5 values (the `it.uuid` helper applies v5 over a fixed namespace when given arguments), NOT the random v4 produced by `it.uuid()` with no arguments. Module-permission ids emitted by `addSeedPermissions` are already v5 and remain unchanged.

#### Scenario: Seed template renders deterministic bounded-context id

- **WHEN** `aurora-catalyst-cli` renders `__bounded_context_name__.seed.ts.eta` for a bounded context
- **THEN** the bounded-context entry `id` is produced by `it.uuid('<bc>')`
- **AND** the value is a deterministic v5 UUID (identical across two renders of the same bounded context)

#### Scenario: Seed template renders deterministic access-permission id

- **WHEN** `aurora-catalyst-cli` renders the same seed template
- **THEN** the `<bc>.access` permission entry `id` is produced by `it.uuid('<bc>.access')`
- **AND** the value is a deterministic v5 UUID identical across two renders

#### Scenario: No bare random uuid remains in the rendered seed

- **WHEN** the seed template is rendered
- **THEN** neither the bounded-context `id` nor the `<bc>.access` permission `id` uses `it.uuid()` with no arguments

### Requirement: CLI template-output test asserts natural-key dedup and deterministic ids

The `aurora-catalyst-cli` test suite MUST include a template-output test, written with the project's Mocha + Chai harness, that renders the seeder and seed templates with a minimal schema and asserts the natural-key conflict attributes and the deterministic v5 ids. The test MUST be written before the template change is considered done (red → green).

#### Scenario: Test verifies seeder conflict attributes

- **WHEN** the CLI test suite runs
- **THEN** a test renders `__bounded_context_name__.seeder.ts.eta` and asserts `conflictAttributes: ['name']` for permissions and `conflictAttributes: ['root']` for bounded contexts

#### Scenario: Test verifies deterministic seed ids

- **WHEN** the CLI test suite runs
- **THEN** a test renders `__bounded_context_name__.seed.ts.eta` twice for the same bounded context and asserts the bounded-context `id` and the `<bc>.access` permission `id` are identical across both renders (deterministic v5)
