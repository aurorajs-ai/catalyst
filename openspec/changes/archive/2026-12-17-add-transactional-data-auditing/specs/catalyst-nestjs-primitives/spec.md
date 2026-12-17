# Spec Delta

## MODIFIED Requirements

### Requirement: SKILL.md inventories catalyst-authored and upstream primitives

The body of `SKILL.md` MUST contain two inventory tables that cover the primitives catalyst uses
today:

- **Catalyst-authored** table with exactly 7 rows (as of change-archival time):
  `@Auth(...permissions)` composite decorator, `AuthenticationJwtGuard`,
  `AuthorizationPermissionsGuard`, `@TenantConstraint(...)`, `@TenantPolicy(...)`, the request-context
  middleware and `@WithSystemContext(...)`. Each row MUST include the primitive's type, purpose, and
  source file path. The two tenant rows and the `@WithSystemContext` row MUST point at
  `packages/core-back/src/domain/`, and MUST state that they reach consumers through the
  `@aurorajs.dev/core-back` specifier because that specifier resolves to the workspace package
  `packages/core-back` — being reachable under an `@aurorajs.dev` specifier does NOT make a primitive
  upstream. The request-context middleware row and the `@WithSystemContext` row MUST point at the
  request-context `README.md` beside the facade for how a new worker, cron or gateway opens its
  context.
- **Upstream catalog** table listing primitives exported by the upstream `@aurorajs.dev/core-back`
  release that are either used in catalyst `@api/` code today or that any custom primitive is likely to
  reach for: at minimum `@Timezone`, `@CurrentAccount`, `@ContentLanguage`,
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
  `backend/src/@aurora/modules/authentication/infrastructure/guards/`,
  `backend/src/@aurora/modules/request-context/`, `packages/core-back/src/domain/decorators/` and
  `packages/core-back/src/domain/request-context/`
- **AND** upstream rows carry the caveat that their semantics may evolve and the canonical reference is
  the source package

#### Scenario: Tenant decorators are listed as catalyst-authored

- **WHEN** `SKILL.md` is scanned for `@TenantConstraint` and `@TenantPolicy`
- **THEN** both appear in the catalyst-authored table with a source path under
  `packages/core-back/src/domain/decorators/`
- **AND** neither appears in the upstream table

#### Scenario: The request-context primitives are listed as catalyst-authored

- **WHEN** `SKILL.md` is scanned for the request-context middleware and `@WithSystemContext`
- **THEN** both appear in the catalyst-authored table
- **AND** both rows point at the request-context `README.md`
- **AND** the skill no longer states that no custom middleware exists in the repo

#### Scenario: Every cited source path resolves

- **WHEN** each source path cited in either inventory table is checked against the repository
- **THEN** every one of them resolves to a file that exists

### Requirement: Anti-patterns section names the six catalyst-nestjs-primitives smells

The body of `SKILL.md` MUST contain an Anti-patterns section enumerating the following smells with
catalyst alternatives:

1. Writing a pipe for field-level validation → use `@ApplySchema` from `catalyst-field-schema`.
2. Writing an interceptor or a decorator for audit logging → declare `auditing` in the module YAML;
   the generated repository records every write of the entity in the write's transaction, with the
   identity read from the request context. No `@Auditing()` decorator exists.
3. Writing a guard for authentication/authorization → use the `@Auth('<pkg>.<mod>.<op>')` composite.
4. Writing a custom guard or interceptor WITHOUT overriding `getRequest` via
   `Api.getRequestFromExecutionContext()` → the primitive silently works in only one API style (REST
   or GraphQL).
5. Hardcoding permission strings in `@UseGuards(...)` directly → use `@Auth('<permission>')`
   composite so metadata + both guards are wired consistently.
6. Re-documenting upstream decorators inside this skill → cross-reference the source; upstream
   semantics evolve and re-documenting creates drift.

#### Scenario: AI about to write @UseGuards directly

- **WHEN** the AI is about to write
  `@UseGuards(AuthenticationJwtGuard, AuthorizationPermissionsGuard)` with manual `Permissions(...)`
  metadata
- **THEN** the Anti-patterns section prescribes `@Auth('<permission>')` composite instead
- **AND** the AI uses `@Auth('<pkg>.<mod>.<op>')` which applies all three pieces consistently

#### Scenario: AI writes a custom guard without the dual-context override

- **WHEN** the AI composes a custom guard that reads the request but forgets to override
  `getRequest`
- **THEN** the Anti-patterns section flags this as smell #4 with the consequence ("works only for
  REST, silently fails on GraphQL") made explicit
- **AND** the AI adds the override with `Api.getRequestFromExecutionContext(context)`

#### Scenario: AI about to capture audit data in a transport

- **WHEN** the AI is about to add a decorator or an interceptor that captures request data for auditing
- **THEN** the Anti-patterns section prescribes declaring `auditing: { isActive: true }` in the module YAML and regenerating
- **AND** the upstream inventory table lists no `@Auditing()` row
