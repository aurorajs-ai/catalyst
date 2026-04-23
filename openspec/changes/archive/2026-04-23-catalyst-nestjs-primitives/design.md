## Context

The catalyst backend uses a small surface of NestJS primitives. An inventory of the codebase at
proposal time shows:

- **Catalyst-authored**: 3 files total — `@Auth(...)` composite decorator at
  `backend/src/@aurora/decorators/auth.decorator.ts`, `AuthenticationJwtGuard` and
  `AuthorizationPermissionsGuard` at `backend/src/@app/authorization-code/guards/`. No custom pipes,
  interceptors, filters, or middleware.
- **Upstream** (`@aurorajs.dev/core-back`): `@Auditing`, `@Timezone`, `@CurrentAccount`,
  `@ContentLanguage`, `@TenantPolicy`, `@TenantConstraint`, `Permissions(...)`, plus helpers like
  `Api.getRequestFromExecutionContext()`.
- **Generic NestJS**: standard decorators (`@Args`, `@Body`, `@Mutation`, `@Query`, `@Resolver`,
  `@Controller`, `@Post`, …) — not catalyst-specific and not worth documenting.

The two catalyst guards share a non-obvious but critical pattern: they override `getRequest()` to
call `Api.getRequestFromExecutionContext()`, which detects whether the current context is REST
(HTTP) or GraphQL and returns the correct request object. Without this override, any custom guard
works in only one API style, silently breaking in the other. Nothing in aurora-old documents this;
nothing in the NestJS public docs documents it either — it is a catalyst-specific idiom.

A second catalyst-specific convention is the `dPermissions.all` shape on IamAccount: a jsonb field
whose runtime shape is `{ all: string[] }`. The `d` prefix denotes "denormalized" — the field caches
all permission strings the account has so that permission-aware guards can read it in O(1) without
traversing roles. Any custom permission-aware primitive must consume `user.dPermissions.all` the
same way `AuthorizationPermissionsGuard` does.

handler-composer (archived 2026-04-22) and field-schema (archived 2026-04-23) both cross-reference
`catalyst-nestjs-primitives` conditionally. Landing the skill closes those fallbacks. Crucially, the
initial plan was to port aurora-old's `nestjs-components.md` verbatim — a 127-line file of generic
NestJS examples with no catalyst specificity. Exploration revealed that plan adds zero value, and
the real skill is much narrower: a catalog + reuse-first gate + two spotlights.

## Goals / Non-Goals

**Goals:**

- Give Claude Code a canonical inventory of catalyst's NestJS primitives (what exists, upstream vs
  catalyst-authored, source paths).
- Document the dual REST/GraphQL context pattern as a catalyst idiom any custom guard or interceptor
  must follow.
- Document the `dPermissions.all` convention so permission-aware custom primitives consume it
  correctly.
- Gate primitive creation through a reuse-first checklist: upstream first, `@Auth` composite second,
  `catalyst-field-schema` third, new primitive only as last resort.
- Provide minimum templates for the five NestJS primitive types with catalyst-contextualized notes
  (dual-context override in guards/interceptors, "probably not a pipe" warning, composite decorator
  anchored on `@Auth`).
- Close the conditional cross-references in handler-composer and field-schema.

**Non-Goals:**

- Porting aurora-old's `nestjs-components.md` verbatim. The content is generic NestJS textbook and
  adds no catalyst-specific value.
- Re-documenting upstream `@aurorajs.dev/core-back` decorators. Re-documenting creates drift; the
  catalog links to source.
- Teaching NestJS fundamentals (execution context, reflection, passport). The skill assumes standard
  NestJS background and focuses on what makes catalyst usage different.
- Documenting how `dPermissions` is populated (that is an iam/account concern, handled by sagas /
  account service mechanics). The skill covers only how guards consume it.
- Fixing any upstream behavior. `@aurorajs.dev/core-back` changes are tracked in the CLI ROADMAP.
- Including audit mode. Audits stay in `catalyst-review-module` at module granularity.

## Decisions

### Decision 1: Reframe from "port aurora-old" to "catalog + gate + spotlight"

The initial proposal inherited the "~95% copy-paste from `nestjs-components.md`" framing from the
aurora-old → catalyst diff. Exploration showed that framing is wrong: viejo's file is generic NestJS
content with no catalyst specificity, and catalyst itself has only 3 hand-authored primitives. This
skill is therefore NOT a port. It is a catalog of what catalyst offers + a reuse-first gate + two
spotlights (dual-context pattern, dPermissions.all convention).

**Rationale**: honesty about scope is more valuable than filling pages. A port of viejo would teach
the AI textbook NestJS it already knows from public docs, while missing the two genuinely
catalyst-specific patterns that exist.

**Alternatives considered**:

- Port the viejo file verbatim. Rejected: zero catalyst value, pollutes the skill with content the
  AI gets elsewhere.
- Skip the skill entirely and leave handler-composer / field-schema's conditional refs in place.
  Rejected: the conditional-fallback phrasing ages poorly and hides the two genuine spotlights
  (dual-context, dPermissions) that the AI needs.

### Decision 2: Step 0 reframed as "reuse-first gate"

The CLI-first gate pattern from handler-composer and field-schema doesn't apply literally —
primitives are hand-written, not CLI-generated. But the spirit (think before you create) carries
over. Step 0 here asks: upstream first, `@Auth` composite second, `catalyst-field-schema` third, new
primitive only as last resort.

**Rationale**: the 4-branch decision tree matches how the AI should actually think about NestJS
primitives in catalyst. Without a gate, the AI invents custom guards that duplicate `@Auth` or
writes pipes that duplicate `@ApplySchema`. The gate redirects each case to the right existing
mechanism.

**Alternatives considered**:

- No gate, just an inventory. Rejected: the AI defaults to "create a new guard" when the task says
  "add auth to endpoint" unless explicitly redirected to `@Auth`. The gate makes the redirection
  primary.
- A gate with only 3 branches (drop the field-schema branch). Rejected: pipe-based field validation
  is a real anti-pattern that the gate should intercept.

### Decision 3: Upstream primitives are cataloged, not re-documented

The skill lists upstream decorators by name + one-line purpose + source path. It does not explain
their internals or provide usage examples beyond what appears in cross-referenced catalyst code.

**Rationale**: upstream semantics evolve independently from catalyst; re-documenting creates drift
and maintenance burden. A catalog with source pointers stays valid as long as the decorator names
remain.

**Alternatives considered**:

- Re-document each upstream primitive with full usage examples. Rejected: duplicates upstream docs,
  creates drift.
- Omit upstream from the inventory. Rejected: the AI needs to know upstream primitives exist so the
  reuse-first gate's first branch ("does upstream already offer this?") has a concrete answer.

### Decision 4: Dual-context and dPermissions.all are spotlights in SKILL.md, not references

Both patterns are short enough to live in the main SKILL.md (a few paragraphs each with a short code
anchor). They do not warrant their own reference files.

**Rationale**: user explicitly confirmed `dPermissions.all` is "una pieza clave del aplicativo" and
deserves prominence. Pushing them to references would hide them behind a second click. They are the
two pieces of catalyst-specific knowledge this skill exists to teach; they belong in the main
routing document.

**Alternatives considered**:

- Split each into its own reference. Rejected: over-fragments a small corpus.
- Inline them without explicit headings. Rejected: they deserve named sections so the AI can find
  them via SKILL.md's table of contents.

### Decision 5: One reference file (`minimum-templates.md`), not multiple

Templates for the 5 primitive types fit in a single ~4KB reference. Splitting (guards.md +
decorators.md + …) would fragment a small corpus without cognitive benefit.

**Rationale**: the real catalyst-specific content lives in SKILL.md (inventory + spotlights). The
templates file is a quick-reference for the rare case when a new primitive is needed; it does not
need navigational splitting.

**Alternatives considered**:

- Five separate reference files, one per primitive type. Rejected: each file would be ~30 lines, not
  worth the fragmentation.
- No reference at all, inline templates in SKILL.md. Rejected: the SKILL.md would balloon; the gate
  would be buried under template code.

### Decision 6: Coordinated cross-reference updates ship in the same change

handler-composer/SKILL.md and field-schema/SKILL.md both contain conditional fallbacks for
`catalyst-nestjs-primitives`. Those fallbacks become stale the moment this skill lands. The change
updates them atomically so there is never an intermediate state where the skill exists but
references still say "(planned — not yet on disk)".

**Rationale**: same bundling logic as field-schema's change (which dropped fallbacks in
handler-composer). Atomic consistency across the backend skill set.

**Alternatives considered**:

- Defer cross-ref updates to a later change. Rejected: creates an intermediate-state misleading
  window; the conditional-fallback phrasing reads awkwardly after the skill lands.
- Bundle with a future nestjs-primitives v1.1. Rejected: no v1.1 is planned or needed.

## Risks / Trade-offs

- **[Risk]** Upstream `@aurorajs.dev/core-back` adds a new decorator that the skill's catalog does
  not mention; the AI does not discover it via this skill. **→ Mitigation**: the catalog is
  explicitly labeled a SNAPSHOT; the reuse-first gate's first branch prescribes "check upstream
  package index before creating any custom primitive"; when `@aurorajs.dev/core-back` bumps
  versions, schedule a skill review (catalyst-review-module should flag).
- **[Risk]** The dual-context spotlight goes stale if `Api.getRequestFromExecutionContext()` is
  renamed or replaced upstream. **→ Mitigation**: the spotlight anchors on the real
  `AuthenticationJwtGuard` file path; an upstream rename triggers a broken-reference signal in
  catalyst code that forces a skill update.
- **[Risk]** `minimum-templates.md` generic NestJS templates invite the AI to create primitives the
  reuse-first gate would reject. **→ Mitigation**: each template opens with a preamble that repeats
  the gate's question ("before copying this, confirm Step 0's decision tree points you here"). The
  templates are explicitly last-resort, not first-reach.
- **[Trade-off]** This skill is smaller than handler-composer or field-schema (one reference, 3
  catalyst-authored items). This is reality, not skimping. A longer skill would require either
  fabricating catalyst content that does not exist or re-documenting upstream material.
- **[Risk]** The `dPermissions.all` shape is typed as `any` in the Sequelize model, so the runtime
  shape depends on account-service population logic that this skill does not document. A change in
  how `dPermissions` is populated (e.g., adding a second key beyond `.all`) breaks assumptions in
  any guard that reads it. **→ Mitigation**: the spotlight cross-references the iam/account model +
  field-schema file paths; if the shape evolves, the skill flags require updates.

## Migration Plan

Strictly additive change + 2 small edits in already-archived handler-composer/SKILL.md + 1 small
edit in field-schema/SKILL.md + 1 row in backend/CLAUDE.md + 1 entry in REGISTRY.md. No runtime
rollback needed. If the skill proves misleading, edit in place or remove the auto-invoke row from
CLAUDE.md (de-invokes on next load).

## Open Questions

- When `catalyst-backend-testing` lands, should it include a section specifically for testing custom
  primitives (guards, interceptors) that extend this skill? Answer: yes — the cross-reference in
  this skill will become unconditional then. Leave the conditional fallback to
  `catalyst-backend-testing` in place for now.
- Does `catalyst-review-module` need a new audit dimension for "custom primitives following
  reuse-first and dual-context conventions"? Deferred: not critical for v1 of this skill;
  re-evaluate if a real regression occurs where someone writes a non-dual-context guard.
