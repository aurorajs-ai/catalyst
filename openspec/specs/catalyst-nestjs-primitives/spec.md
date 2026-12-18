# catalyst-nestjs-primitives Specification

## Purpose
TBD - created by archiving change catalyst-nestjs-primitives. Update Purpose after archive.

## Requirements

### Requirement: Skill exists with canonical metadata

A skill SHALL exist at `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` with YAML
frontmatter including `name: catalyst-nestjs-primitives`, a `description` field listing explicit
trigger phrases (writing or reasoning about a guard / interceptor / pipe / filter / custom decorator
in catalyst backend; choosing between `@Auth` composite and a custom guard; understanding the dual
REST/GraphQL context pattern; understanding the `dPermissions.all` convention), and the standard
`license: MIT` plus `metadata.author: aurora` fields used by the other project skills.

#### Scenario: Skill frontmatter resolves

- **WHEN** the skill file is read by Claude Code's skill loader
- **THEN** the `name` field resolves to `catalyst-nestjs-primitives`
- **AND** the `description` field includes explicit trigger phrases ("guard", "interceptor", "pipe",
  "filter", "custom decorator", "@Auth", "dPermissions.all", "dual REST/GraphQL context")
- **AND** the frontmatter shape matches the one used by `catalyst-handler-composer` and
  `catalyst-field-schema`

### Requirement: SKILL.md opens with a Step 0 — Reuse-first gate

The body of `SKILL.md` MUST begin with a "Step 0 — Reuse-first gate" section that appears BEFORE
"When to Use" and routes every primitive-related task through a four-branch decision tree:

1. **Does `@aurorajs.dev/core-back` already export it?** → use the upstream decorator.
2. **Is the task "protect an endpoint"?** → use the `@Auth('<pkg>.<mod>.<op>')` composite.
3. **Is it field-level validation or formatting?** → return to `catalyst-field-schema`.
4. **Truly new primitive needed?** → proceed to `references/minimum-templates.md` (with dual-context
   override non-negotiable for guards/interceptors).

The section MUST state explicitly that this is a variant of the CLI-first gate pattern adapted for
hand-written primitives (primitives are not CLI-generated; the gate's purpose is to avoid
duplication, not to avoid bypassing the generator).

#### Scenario: AI asked to add authentication to an endpoint

- **WHEN** the AI is asked to protect a resolver or controller with auth + permission checks
- **THEN** Step 0 routes the AI to `@Auth('<pkg>.<mod>.<op>')` composite, not to a new custom guard
- **AND** Step 0 explains that `@Auth` combines Permissions metadata + AuthenticationJwtGuard +
  AuthorizationPermissionsGuard

#### Scenario: AI considers writing a pipe for field validation

- **WHEN** the AI considers writing a pipe to validate a field (e.g., a maxLength check on
  `payload.name`)
- **THEN** Step 0 routes the AI to `catalyst-field-schema` (use `@ApplySchema` with the
  field-schema's `rules` / `maxLength`)
- **AND** Step 0 marks writing a pipe for this case as an anti-pattern

#### Scenario: AI needs a truly new primitive

- **WHEN** the AI has exhausted the first three gate branches (no upstream, not an auth use case,
  not field-level validation)
- **THEN** Step 0 directs the AI to `references/minimum-templates.md`
- **AND** the preamble of each template in that file reminds the AI that dual-context override is
  non-negotiable for guards/interceptors that read the request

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

### Requirement: SKILL.md documents the dual REST/GraphQL context pattern

The body of `SKILL.md` MUST include a dedicated section (named "Dual REST/GraphQL context pattern"
or equivalent) that explains the `Api.getRequestFromExecutionContext()` helper from
`@aurorajs.dev/core-back` and the consequence for any custom guard or interceptor: the default
`getRequest(context)` method on `CanActivate` / `NestInterceptor` handles HTTP contexts only; to
support both REST and GraphQL, the primitive MUST override `getRequest` to call
`Api.getRequestFromExecutionContext(context)`.

The section MUST anchor on the real `AuthenticationJwtGuard` code from
`backend/src/@app/authorization-code/guards/authentication-jwt.guard.ts` and include at least one
example of the override.

#### Scenario: AI writes a custom guard

- **WHEN** the AI composes a new guard in catalyst backend
- **THEN** `SKILL.md` prescribes overriding `getRequest(context)` with
  `Api.getRequestFromExecutionContext(context)`
- **AND** `minimum-templates.md`'s Guard template shows the override as mandatory, not optional

### Requirement: SKILL.md documents the dPermissions.all convention

The body of `SKILL.md` MUST include a dedicated section (named "`dPermissions.all` convention" or
equivalent) that explains the runtime shape (`{ all: string[] }`), the storage (`jsonb` field on
IamAccount, see `iam-account.field-schema.ts`), the denormalization intent (the `d` prefix), and how
`AuthorizationPermissionsGuard` consumes it via `this.getRequest(context).user.dPermissions.all`
with `Arr.intersects`.

The section MUST prescribe that any custom permission-aware primitive reads `dPermissions.all` the
same way, and MUST clarify that how `dPermissions` is populated is an iam/account concern out of
scope for this skill.

#### Scenario: AI writes a permission-aware custom guard

- **WHEN** the AI composes a guard that needs to check the authenticated user's permissions
- **THEN** the guard reads `this.getRequest(context).user.dPermissions.all` (not a different path,
  not role traversal)
- **AND** the check uses `Arr.intersects` from `@aurorajs.dev/core-back` for set comparison

### Requirement: references/minimum-templates.md provides five catalyst-contextualized templates

A single reference file SHALL exist at
`backend/.claude/skills/catalyst-nestjs-primitives/references/minimum-templates.md` containing
minimum-viable templates for the five NestJS primitive types (Guard, Interceptor, Pipe, Exception
Filter, Custom Decorator — with Custom Decorator split into composite via `applyDecorators` and
param via `createParamDecorator`).

Each template MUST:

- Open with a preamble restating Step 0's question ("before copying this, confirm the reuse-first
  gate's decision tree points you here; otherwise go back").
- Be under ~40 lines.
- Embed catalyst-specific context where relevant (dual-context override mandatory in Guard and
  Interceptor templates; composite decorator anchored on the real `@Auth` pattern from
  `backend/src/@aurora/decorators/auth.decorator.ts`; Pipe template includes a "probably not the
  right tool — see catalyst-field-schema" pre-patter).

#### Scenario: AI opens the Guard template

- **WHEN** the AI opens the Guard template in `references/minimum-templates.md`
- **THEN** the template shows the mandatory `getRequest` override using
  `Api.getRequestFromExecutionContext(context)`
- **AND** the preamble points back to Step 0's reuse-first gate

#### Scenario: AI opens the Pipe template

- **WHEN** the AI opens the Pipe template
- **THEN** the preamble warns that field-level validation belongs in `catalyst-field-schema`
  (`@ApplySchema`, `rules`, `maxLength`), not in a pipe
- **AND** the template is presented as a last-resort for cases the field-schema cannot express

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

### Requirement: Already-archived skill cross-references become unconditional

The `catalyst-handler-composer` and `catalyst-field-schema` skills MUST reference
`catalyst-nestjs-primitives` unconditionally wherever they mention it. Specifically,
`handler-composer/SKILL.md` (both frontmatter description and Cross-references section) and
`field-schema/SKILL.md` (Cross-references section) MUST drop any "when catalyst-nestjs-primitives
exists, otherwise consult source" or "(planned — not yet on disk)" fallback paragraphs and replace
them with direct pointers to the new skill.

#### Scenario: handler-composer references primitives

- **WHEN** `backend/.claude/skills/catalyst-handler-composer/SKILL.md` is scanned for
  `catalyst-nestjs-primitives` mentions
- **THEN** every mention is unconditional (no "when it lands" or "(planned)" qualifiers)
- **AND** links point to `catalyst-nestjs-primitives/SKILL.md` or to specific sections of
  `references/minimum-templates.md`

#### Scenario: field-schema references primitives

- **WHEN** `backend/.claude/skills/catalyst-field-schema/SKILL.md` is scanned for
  `catalyst-nestjs-primitives` mentions
- **THEN** every mention is unconditional

### Requirement: Skill is registered in discovery artifacts under Application Layer

The skill MUST be registered in two places:

1. `backend/CLAUDE.md` — a new row in the "Skills (Auto-invoke based on context)" table with a
   trigger phrase (e.g., "Writing or reasoning about a guard / interceptor / pipe / filter / custom
   decorator; understanding `@Auth` composite or `dPermissions.all` convention; dual REST/GraphQL
   context pattern") and the file path. The Project Skills Index one-liner at the bottom MUST list
   `skills/catalyst-nestjs-primitives:{SKILL.md,references/minimum-templates.md}`.
2. `.claude/skills/REGISTRY.md` — a new entry under the existing **Application Layer** subcategory
   of the backend scope, with no new subcategory introduced.

#### Scenario: Auto-invoke fires

- **WHEN** a user asks to write or reason about a NestJS primitive, to add auth to an endpoint, or
  to understand `dPermissions.all`
- **THEN** Claude Code loads `catalyst-nestjs-primitives/SKILL.md` before producing code

#### Scenario: Registry in sync

- **WHEN** `.claude/skills/REGISTRY.md` is opened
- **THEN** an entry for `catalyst-nestjs-primitives` exists under the **Application Layer**
  subcategory of the backend scope alongside `catalyst-handler-composer` and `catalyst-field-schema`
- **AND** no new subcategory was introduced

### Requirement: SKILL.md documents the tenant decorators' contract

The body of `SKILL.md` MUST include a dedicated section for the two tenant decorators that states, at
minimum:

- the arguments each one takes (the tenant property name, the column shape, and the positional indices
  of the argument each operates on plus the account), and that a generated module receives them filled
  in by the generator rather than relying on defaults;
- for `@TenantConstraint`, the relation contract: it receives the aggregate's field schema, the relations
  declared traversable (`relationship.traversableInTenantScope` in the YAML) and the position of every
  caller-controlled query input; it rejects with a 400 — never strips — every relation path not
  declared, across `where`, `relations`, dotted `order`, dotted aggregation paths, the aggregated field
  argument and the client `constraint`; a declared relation is crossed one hop only; and a module that
  declares nothing rejects every relation;
- that the account is typed structurally — the decorators live in a package that MUST NOT import an IAM
  type, so the parameter is a shape carrying the caller's derived tenant list, not an IAM aggregate;
- that both fail closed: a missing principal is an error, and an empty tenant scope means "nothing",
  never "everything";
- that the enforcement boundary is the transport layer, so an internal caller that bypasses the
  resolver or controller is NOT scoped by them;
- a pointer to the `tenant-scope-decorators` capability spec for the behavioral contract, so the skill
  does not restate scenarios that live there.

The section MUST NOT describe the decorators as a persistence-level or database-level guarantee, and
MUST NOT describe a declared traversable relation as tenant-scoped.

#### Scenario: AI asked how to scope a module by tenant

- **WHEN** the AI reads `SKILL.md` to add tenant scoping to a module
- **THEN** the tenant section states the decorator arguments, the structural account type, the
  fail-closed behavior, and the transport-layer boundary
- **AND** it points to the `tenant-scope-decorators` capability spec rather than repeating its scenarios

#### Scenario: AI checks whether an internal caller is scoped

- **WHEN** the AI asks whether a cross-context service call is tenant-scoped by these decorators
- **THEN** `SKILL.md` answers no, and names the transport layer as the enforcement point

#### Scenario: AI needs a relation in a tenant-scoped screen

- **WHEN** the AI asks why a tenant-scoped read answers 400 to a `relations` or dotted `order` entry
- **THEN** `SKILL.md` names the deny-by-default relation contract and the YAML key that declares a
  relation traversable one hop
