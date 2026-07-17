# backend-module-generator (delta)

## ADDED Requirements

### Requirement: Many-to-many pivot modules seed their permissions

Generating a many-to-many pivot module SHALL seed the pivot's CRUD permissions, the same way a first-class aggregate module does. The pivot-reference generation step (`addPivotReferences`) MUST call the code-writer's permission-seeding routine (`addSeedPermissions`) for each pivot's `CodeWriter`, mirroring the call the owning-module reference step (`addReferences`) already makes. Without this, the pivot module is generated with no seeded permissions, and any endpoint guarded by a pivot permission is unreachable.

The seeding MUST use the pivot's own bounded context and module identifiers (as already configured on the pivot's `CodeWriter`), so a pivot living in a different bounded context than its owning module seeds under the pivot's bounded context.

#### Scenario: pivot module seeds its CRUD permissions

- **WHEN** the codegen processes a many-to-many relationship whose pivot module has not yet been seeded
- **THEN** `addPivotReferences` invokes `addSeedPermissions` on the pivot's `CodeWriter`
- **AND** the pivot's CRUD permissions are seeded under the pivot's own bounded context

### Requirement: Many-to-many pivot repository hooks surface write failures

The generated parent repository's many-to-many pivot hooks SHALL surface a pivot write failure instead of swallowing it. Both the create hook (`createdAggregateHook`) and the update hook (`updatedByIdAggregateHook`) MUST re-throw the caught error after logging it, so a failed pivot insert/delete propagates as a failed create/update mutation rather than returning silent success.

This requirement governs only error propagation (no silent success). Transactional atomicity — wrapping the parent write and the pivot hook in a single database transaction so that a failed pivot write rolls back the parent write — is explicitly OUT OF SCOPE and left as a follow-up, because it requires a change to the core-back base repository's `create`/`updateById` flow (which affects every aggregate) rather than a code-generation change. The re-throw is a strict improvement over today's silent success and does not depend on the transactional follow-up.

#### Scenario: failed pivot write in the create hook propagates

- **WHEN** the generated `createdAggregateHook` catches an error from the pivot insert
- **THEN** the emitted hook logs the error AND re-throws it (the create mutation fails)

#### Scenario: failed pivot write in the update hook propagates

- **WHEN** the generated `updatedByIdAggregateHook` catches an error from the pivot reconciliation (insert/delete)
- **THEN** the emitted hook logs the error AND re-throws it (the update mutation fails)
