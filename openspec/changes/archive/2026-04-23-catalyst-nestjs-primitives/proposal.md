## Why

handler-composer and field-schema both conditionally cross-reference `catalyst-nestjs-primitives`
("when it exists, otherwise consult source"). Landing this skill closes those fallbacks and gives
Claude Code a canonical reference for the catalyst backend's guards, custom decorators, and related
NestJS primitives.

A mid-proposal reframe emerged from exploration and must be captured honestly here: the initial plan
— inherited from the aurora-old → catalyst diff — was "~95% copy-paste from
`aurora/backend/.claude/skills/aurora-development/nestjs-components.md`". That plan is wrong. The
viejo file is 127 lines of generic NestJS textbook examples (Guard, Interceptor, Pipe, Filter,
Custom Decorator) with zero catalyst-specific content. Porting it adds no value the AI cannot derive
from public NestJS docs. The REAL catalyst-authored surface is small:

- `@Auth(...permissions)` in `backend/src/@aurora/decorators/auth.decorator.ts` — composite
  decorator that applies `Permissions(...)` metadata +
  `UseGuards(AuthenticationJwtGuard, AuthorizationPermissionsGuard)`.
- `AuthenticationJwtGuard` in
  `backend/src/@app/authorization-code/guards/authentication-jwt.guard.ts` — extends passport's
  `AuthGuard('jwt')`, overrides `getRequest()` via `Api.getRequestFromExecutionContext()` to work
  across both REST and GraphQL contexts.
- `AuthorizationPermissionsGuard` in the same folder — reads the `permissions` reflection metadata
  set by `Permissions(...)` and checks `user.dPermissions.all` via `Arr.intersects`.

Zero custom pipes, interceptors, filters, or middleware exist in catalyst today. Everything else
(`@Timezone`, `@Auditing`, `@CurrentAccount`, `@ContentLanguage`, `@TenantPolicy`,
`@TenantConstraint`, `Permissions`) comes from upstream `@aurorajs.dev/core-back`, not from the
catalyst repo.

So the skill is NOT a port. It is a **catalog + reuse-first gate + spotlight on the one
catalyst-specific pattern worth teaching**: the dual REST/GraphQL context via
`Api.getRequestFromExecutionContext()`, which any custom guard or interceptor MUST implement to work
across both API styles. Plus a second spotlight on the `dPermissions.all` convention on IamAccount
(jsonb field, `d` prefix = denormalized, shape `{ all: string[] }`), which any custom
permission-aware primitive must consume.

## What Changes

- Create a new skill `catalyst-nestjs-primitives` at
  `backend/.claude/skills/catalyst-nestjs-primitives/` with a routing `SKILL.md` plus one reference
  `references/minimum-templates.md`. The SKILL.md contains a **Step 0 — Reuse-first gate** (a
  variant of the CLI-first gate pattern adapted for hand-written primitives), an inventory of
  catalyst-authored primitives (3 items) and upstream primitives (catalog-only, no
  re-documentation), the dual-context pattern spotlight, the `dPermissions.all` convention
  spotlight, and anti-patterns. The reference provides minimum templates for the five NestJS
  primitive types with catalyst-contextualized notes.
- Document that upstream `@aurorajs.dev/core-back` primitives are cataloged by name + purpose +
  source pointer, never re-documented. Upstream semantics can evolve; re-documenting creates drift.
- Update `catalyst-handler-composer` and `catalyst-field-schema` cross-references (same change,
  coupling): drop the "when catalyst-nestjs-primitives exists, otherwise..." conditional fallbacks.
  Refs become unconditional.
- Register the new skill in `backend/CLAUDE.md` auto-invoke table and under the existing
  **Application Layer** subcategory of `.claude/skills/REGISTRY.md` (no new subcategory).

## Capabilities

### New Capabilities

- `catalyst-nestjs-primitives`: the AI-facing skill that catalogs catalyst's NestJS primitives (3
  catalyst-authored + upstream catalog), documents the dual REST/GraphQL context pattern via
  `Api.getRequestFromExecutionContext()`, documents the `dPermissions.all` convention, and provides
  minimum templates for the rare case when a new primitive is truly needed.

### Modified Capabilities

<!-- No baseline capability spec is modified via delta. handler-composer's and field-schema's baselines don't constrain cross-reference wording, so updating their internal cross-refs is a file edit captured in tasks.md, not a spec-delta change. -->

## Impact

- **Files created**:
  - `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md`
  - `backend/.claude/skills/catalyst-nestjs-primitives/references/minimum-templates.md`
- **Files modified**:
  - `backend/.claude/skills/catalyst-handler-composer/SKILL.md` — frontmatter description and
    Cross-references section drop the "when it lands" fallback for `catalyst-nestjs-primitives`
  - `backend/.claude/skills/catalyst-field-schema/SKILL.md` — Cross-references section drops the
    "planned — not yet on disk" fallback for `catalyst-nestjs-primitives`
  - `backend/CLAUDE.md` — add auto-invoke row + update Project Skills Index
  - `.claude/skills/REGISTRY.md` — new entry under the existing Application Layer subcategory
    (regenerated via `catalyst-update-skill-registry` or direct edit)
- **Files NOT modified** (scope boundary):
  - `aurora-catalyst-cli/ROADMAP.md` — no roadmap-level impact.
  - `@aurorajs.dev/core-back` — upstream; out of scope.
- **Dependencies**: none blocking. handler-composer and field-schema are archived; their cross-ref
  updates are edits to existing files.
- **No runtime code changes**. Documentation + skill only.
