## ADDED Requirements

### Requirement: Pivot aggregates skip frontend UI emission

Pivot aggregates (auto-derived from many-to-many relationships in parent YAMLs) SHALL NOT receive frontend UI components (`<mod>-list.component.ts`, `<mod>-detail.component.ts`, `<mod>-form.component.ts`, `<mod>-form-embed.component.ts`, `<mod>-list-actions-cell.component.ts`, `<mod>.columns.ts`) nor a barrel `index.ts`. The codegen MUST extend the per-pivot `excludedFiles` list with these paths inside `front.handler.ts::generateModulePivotFiles`.

Pivot aggregates SHALL continue to receive their data-access (`<mod>.list-config.ts`, `<mod>.detail-config.ts`, `<mod>.graphql.ts`, `<mod>.resolvers.ts`) and their type entries in `aurora.types.ts`. These are consumed by the manager widget's orchestrator (`useRelationshipPivot`) per the umbrella architectural rule.

The Aurora architectural rule encoded by this requirement: pivots are NEVER first-class frontend subjects. They exist as backend storage for an m2m relationship; their UI representation is the widget on the m2m field on one or both parent aggregates. There is no schema flag to override this rule — it is structural.

#### Scenario: Pivot aggregate skips UI emission

- **WHEN** the codegen processes a parent aggregate with at least one many-to-many relationship that synthesizes a pivot (e.g. `iam/role` with `permissions` m2m → `iam/permission-role` pivot)
- **THEN** the codegen does NOT emit `permission-role-list.component.ts`, `permission-role-detail.component.ts`, `permission-role-form.component.ts`, `permission-role-form-embed.component.ts`, `permission-role-list-actions-cell.component.ts`, `permission-role.columns.ts`, or `index.ts` for the pivot
- **AND** the codegen DOES emit `permission-role.list-config.ts`, `permission-role.detail-config.ts`, `permission-role.graphql.ts`, `permission-role.resolvers.ts`, and includes the `IamPermissionRole` type in `aurora.types.ts`

#### Scenario: Non-pivot aggregate is unaffected

- **WHEN** the codegen processes a non-pivot aggregate (e.g. `iam/role`, `iam/account`)
- **THEN** the codegen emits the full set of frontend UI components AND data-access AND types as before

### Requirement: Codegen detects pivot aggregates structurally

The codegen SHALL provide a helper `isPivotAggregate(schema)` that returns `true` iff every non-system property of the schema is a `relationship.type === 'many-to-one'`. System properties are: `id`, `rowId`, `createdAt`, `updatedAt`, `deletedAt`. The detection rule does NOT require a schema flag and does NOT perform cross-schema lookups.

This helper is used by the orphan-warning emitter to identify which pre-existing files at the destination directory belong to pivot aggregates. It is NOT used to decide whether to emit a pivot in the first place — that decision is made by `generateModulePivotFiles` iterating m2m relationships in parent YAMLs.

#### Scenario: Aggregate with two many-to-one FKs is detected as a pivot

- **WHEN** the codegen evaluates a schema whose aggregate properties are `id`, `rowId`, `permissionId` (many-to-one), `roleId` (many-to-one), and standard timestamps
- **THEN** `isPivotAggregate(schema)` returns `true`

#### Scenario: Aggregate with mixed properties is NOT a pivot

- **WHEN** the codegen evaluates a schema whose aggregate properties include `name`, `defaultRedirection`, `isMaster`, plus FKs and m2m relationships
- **THEN** `isPivotAggregate(schema)` returns `false` (because `name`, `defaultRedirection`, `isMaster` are non-FK, non-system properties)

#### Scenario: Aggregate with only system properties (degenerate) is NOT a pivot

- **WHEN** the codegen evaluates a schema whose aggregate properties consist only of `id`, `rowId`, and timestamps (no FKs at all)
- **THEN** `isPivotAggregate(schema)` returns `false` (a pivot must have at least one FK)

### Requirement: Codegen emits `[ORPHAN PIVOT FILES]` warning for pre-existing pivot UI files

When the codegen finishes generating a pivot aggregate's frontend module, it SHALL scan the destination directory for files matching the now-excluded paths. For each such file present on disk, it SHALL print a `[ORPHAN PIVOT FILES]` warning in the always-visible category (red, not gated by `--verbose`).

The warning format MUST list each orphan file with a clear "safe to delete" marker and SHOULD list the kept files with a "KEEP" marker for completeness.

The codegen MUST NOT delete any file automatically — the developer reviews the warning and runs `rm` manually.

#### Scenario: Existing project regenerates a previously-emitted pivot

- **WHEN** the codegen processes a pivot aggregate AND the destination directory contains pre-existing files matching the excluded paths (e.g. from a regen prior to this change)
- **THEN** the codegen prints `[ORPHAN PIVOT FILES] <bc>/<pivot>/` followed by a list of files marked `✗` (safe to delete) and `✓` (keep — used by manager widget)
- **AND** does NOT delete any file
- **AND** the developer is expected to run `rm` on the listed orphan files

#### Scenario: Fresh pivot regen has no orphan files to warn about

- **WHEN** the codegen processes a pivot aggregate for the first time (destination directory contains only the data-access files about to be emitted)
- **THEN** no `[ORPHAN PIVOT FILES]` warning is printed (there are no pre-existing files matching the excluded paths)
