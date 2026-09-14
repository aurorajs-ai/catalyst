## ADDED Requirements

### Requirement: SKILL.md documents the tenant decorators' contract

The body of `SKILL.md` MUST include a dedicated section for the two tenant decorators that states, at
minimum:

- the arguments each one takes (the tenant property name, the column shape, and the positional indices
  of the argument each operates on plus the account), and that a generated module receives them filled
  in by the generator rather than relying on defaults;
- that the account is typed structurally — the decorators live in a package that MUST NOT import an IAM
  type, so the parameter is a shape carrying the caller's derived tenant list, not an IAM aggregate;
- that both fail closed: a missing principal is an error, and an empty tenant scope means "nothing",
  never "everything";
- that the enforcement boundary is the transport layer, so an internal caller that bypasses the
  resolver or controller is NOT scoped by them;
- a pointer to the `tenant-scope-decorators` capability spec for the behavioral contract, so the skill
  does not restate scenarios that live there.

The section MUST NOT describe the decorators as a persistence-level or database-level guarantee.

#### Scenario: AI asked how to scope a module by tenant

- **WHEN** the AI reads `SKILL.md` to add tenant scoping to a module
- **THEN** the tenant section states the decorator arguments, the structural account type, the
  fail-closed behavior, and the transport-layer boundary
- **AND** it points to the `tenant-scope-decorators` capability spec rather than repeating its scenarios

#### Scenario: AI checks whether an internal caller is scoped

- **WHEN** the AI asks whether a cross-context service call is tenant-scoped by these decorators
- **THEN** `SKILL.md` answers no, and names the transport layer as the enforcement point

## MODIFIED Requirements

### Requirement: SKILL.md inventories catalyst-authored and upstream primitives

The body of `SKILL.md` MUST contain two inventory tables that cover the primitives catalyst uses
today:

- **Catalyst-authored** table with exactly 5 rows (as of change-archival time):
  `@Auth(...permissions)` composite decorator, `AuthenticationJwtGuard`,
  `AuthorizationPermissionsGuard`, `@TenantConstraint(...)` and `@TenantPolicy(...)`. Each row MUST
  include the primitive's type, purpose, and source file path. The two tenant rows MUST point at
  `packages/core-back/src/domain/decorators/`, and MUST state that they reach consumers through the
  `@aurorajs.dev/core-back` specifier because that specifier resolves to the workspace package
  `packages/core-back` — being reachable under an `@aurorajs.dev` specifier does NOT make a primitive
  upstream.
- **Upstream catalog** table listing primitives exported by the upstream `@aurorajs.dev/core-back`
  release that are either used in catalyst `@api/` code today or that any custom primitive is likely to
  reach for: at minimum `@Timezone`, `@Auditing`, `@CurrentAccount`, `@ContentLanguage`,
  `Permissions(...)`. `@TenantPolicy` and `@TenantConstraint` MUST NOT appear in this table: they do not
  exist upstream, and listing them there is the drift this change corrects. Each row MUST be ONE line
  with name + purpose + source path (no internal re-documentation).

The upstream table MUST carry a preamble stating it is a SNAPSHOT that does not replace the upstream
package's own documentation.

Neither table MUST list a primitive that cannot be resolved from the path the row cites. A row whose
source path does not exist is a defect, not a forward declaration.

#### Scenario: AI asked what primitives catalyst offers

- **WHEN** the AI reads `SKILL.md` to enumerate the available primitives
- **THEN** both inventory tables are visible
- **AND** catalyst-authored rows link to the exact file paths in `backend/src/@aurora/decorators/`,
  `backend/src/@aurora/modules/authentication/infrastructure/guards/` and
  `packages/core-back/src/domain/decorators/`
- **AND** upstream rows carry the caveat that their semantics may evolve and the canonical reference is
  the source package

#### Scenario: Tenant decorators are listed as catalyst-authored

- **WHEN** `SKILL.md` is scanned for `@TenantConstraint` and `@TenantPolicy`
- **THEN** both appear in the catalyst-authored table with a source path under
  `packages/core-back/src/domain/decorators/`
- **AND** neither appears in the upstream table

#### Scenario: Every cited source path resolves

- **WHEN** each source path cited in either inventory table is checked against the repository
- **THEN** every one of them resolves to a file that exists
