## Context

Aurora Catalyst's backend expresses validation and formatting declaratively. Each module emits a
`*.field-schema.ts` file from its YAML that feeds three decorators (`@Sanitize`, `@Format`,
`@ApplySchema`) imported from `@aurorajs.dev/core-back`. Behind the decorators, a registry of 16
type handlers (`id`, `varchar`, `text`, `char`, `password`, `enum`, `boolean`, `timestamp`, `date`,
`array`, `jsonb`, `json`, `bigint`, `smallint`, `int`, `decimal`) implements per-type
`validate / sanitize / format` semantics. On the query side, `@aurorajs.dev/core-common` exports
`QueryStatement` (where, include, order, limit, offset, …) and a 40+ value `Operator` enum that
provides typed access to filter operators.

handler-composer v2.0 uses all of this but documents none of it in depth. Its cross-references to
`catalyst-field-schema` are conditional: "when the skill exists, read it; otherwise read source".
The fallbacks leak the complexity up to the reader. Landing this skill both closes those fallbacks
and establishes the declarative layer as a first-class concept.

A parallel concern: `formatRecord()` only iterates top-level schema fields. Relations loaded via
`QueryStatement.include` appear in the output but pass through unfiltered, meaning sensitive fields
(password hashes, tokens) leak when a relation is included. This is a real security vulnerability,
tracked upstream as SPEC-07 in `aurora-catalyst-cli/ROADMAP.md`. The skill's scope stops at
documenting the gap + workaround; fixing the runtime is out of scope here.

## Goals / Non-Goals

**Goals:**

- Give Claude Code a canonical reference for every element of the declarative data-access layer —
  FieldSchema, the three decorators, Obj.diff, QueryStatement, Operator, include.
- Inherit the Step 0 CLI-First Gate convention: field-schema.ts files are CLI-generated;
  hand-editing is the Step 0 violation.
- Document all three decorators first-class (not just @ApplySchema), including `@Sanitize` alone
  despite zero current real usage — the pattern exists for SRP reasons (write-only flows without a
  return shape).
- Document the `Operator` enum fully even though no current backend code uses it — forward-looking
  for when custom business rules start landing.
- Anchor examples in real on-disk code: `iam/user` (password), `iam/account` (enum/array/jsonb),
  `iam/tag` (minimal), `library/book` (QueryStatement signatures).
- Document the `include`-related security gap truthfully with a workaround and a cross-reference to
  SPEC-07. Not documenting would deceive the AI into unsafe patterns.
- Update handler-composer cross-references to unconditional in the same change, removing the
  "planned skill" fallbacks.

**Non-Goals:**

- Fixing SPEC-07 (recursive `formatRecord`). That's a cross-repo upstream change
  (`@aurorajs.dev/core-back`) tracked in the CLI ROADMAP.
- Documenting YAML `relationship` metadata. That belongs to `catalyst-schema` skill's territory;
  field-schema.ts surfaces only the bare `type: 'id'` FK without relationship info.
- Teaching Sequelize, class-validator, or underlying ORM internals. The skill stays at the
  abstraction level of `FieldSchema` + decorators + `QueryStatement`.
- Covering the type handlers' implementation in depth (how `formatRecord` walks the schema
  internally). The skill teaches usage, not runtime internals.
- Including AUDIT mode. Same stance as handler-composer: audit stays in `catalyst-review-module` at
  module granularity.

## Decisions

### Decision 1: Step 0 CLI-First Gate inherited from handler-composer v2.0

The skill begins with a Step 0 section that routes every field-schema task through the CLI:

1. Need a new/changed field → edit YAML's `aggregateProperties`, run
   `catalyst load back module --name=<bc>/<module> --force`.
2. Need a different type semantic (e.g., password's bcrypt rounds) → upstream change to
   `@aurorajs.dev/core-back`, out of scope.
3. Hand-edit a `*.field-schema.ts` → STOP, back to step 1.

**Rationale**: `field-schema.ts` is CLI-generated from YAML. The lockfile + integrity-hash mechanism
that protects every generated file applies equally here. Without the gate, the AI hand-edits a
field-schema to add a field, the next regeneration detects a mismatch, and the CLI emits a `.origin`
conflict. Identical failure mode to handler-composer, same mitigation.

**Alternatives considered**:

- Omit the gate ("field-schemas rarely change, the AI won't hand-edit"). Rejected: consistency
  across backend skills is more valuable than assuming a rare case; the gate is short.

### Decision 2: Two references, split by cognitive context

The skill ships `field-schema-and-decorators.md` (how data is validated and formatted) and
`query-statement.md` (how data is retrieved). Not one monolithic reference, not four fine-grained
ones.

**Rationale**: different triggers. A handler author reaches for decorators-and-types when wiring
`@ApplySchema` on `main()`. A handler author reaches for query-statement when composing a custom
filter. Keeping them separate lets the AI load only the one it needs. Same split-for-trigger-clarity
logic used in handler-composer's per-archetype references.

**Alternatives considered**:

- One large reference. Rejected: a 10KB+ reference with unrelated concerns (decorators vs querying)
  forces the AI to scroll past content it doesn't need, risking that it reads neither carefully.
- Four fine references (FieldSchema, decorators, Obj.diff, QueryStatement, Operator). Rejected:
  over-fragmented; Obj.diff lives next to the decorators because it ships with `@ApplySchema` in
  update flows; Operator lives next to QueryStatement because they're always used together.

### Decision 3: All three decorators documented as first-class

`@Sanitize`, `@Format`, and `@ApplySchema` each get their own section in the decorators reference.
`@ApplySchema` is the most used; `@Format` covers reads; `@Sanitize` alone has zero current real
usage but is kept for SRP-oriented write-only flows.

**Rationale**: user explicitly requested `@Sanitize` coverage. The composed `@ApplySchema` is
sanitize + format — documenting only the composite hides the building blocks. A write-only flow
(batch ingest that returns no entity) needs `@Sanitize` alone and is a legitimate pattern that may
emerge.

**Alternatives considered**:

- Document `@ApplySchema` only, mention `@Sanitize` / `@Format` as "underlying primitives, rarely
  used directly". Rejected: user pushback on SRP grounds.

### Decision 4: `Operator` enum documented despite zero current usage

The reference includes the full operator catalog (40+ values grouped logically), examples of typed
usage, and the anti-pattern of string literals (`'[iLike]'`) with typo/drift risk.

**Rationale**: user confirmed Operator usage becomes habitual as custom business rules land. Today
backend has zero real usage, so there's no anchor — the reference calls this out explicitly and uses
a synthesized example with a note. Documenting forward-looking is cheaper than retrofitting once the
first custom filter lands and the AI invents its own string-literal pattern.

**Alternatives considered**:

- Skip the Operator section until real usage exists. Rejected: the string-literal anti-pattern is
  the kind of thing the AI invents when documentation is silent; documenting prevents the drift from
  ever starting.

### Decision 5: Security gap documented + workaround + SPEC-07 pointer

The `include` section of `query-statement.md` explicitly describes the `formatRecord` non-recursion
behavior, provides a concrete fuga example (`account.user.password`), prescribes the workaround
(manually format related records before returning; or avoid `include` for entities with sensitive
fields), and cross-references SPEC-07.

**Rationale**: not documenting the gap would deceive the AI into writing unsafe code. Documenting
without a workaround leaves it paralyzed. Documenting with the workaround + upstream pointer gives
it safe current-behavior and clear expectation of when the constraint lifts.

**Alternatives considered**:

- Document without workaround ("`include` leaks sensitive data, use with caution"). Rejected: the AI
  needs actionable guidance, not a scare.
- Defer to SPEC-07 ("see SPEC-07 for details"). Rejected: SPEC-07 is a future change, not a current
  reference; the AI consulting the skill today needs the workaround now.

### Decision 6: Relationship metadata NOT covered in this skill

The YAML's `relationship` property (`type: many-to-one`, `aggregateName: IamTenant`, …) flows into
Sequelize models and YAML validation, but in the generated field-schema it surfaces only as a bare
`type: 'id'` entry. Documenting relationships here would duplicate `catalyst-schema` skill's
territory.

**Rationale**: `catalyst-schema` (monorepo root scope) is the source of truth for YAML analysis and
DDD semantics. This skill's cross-reference to it is sufficient.

**Alternatives considered**:

- Mirror relationship documentation here for self-containedness. Rejected: duplicates the other
  skill, invites drift.

### Decision 7: handler-composer cross-ref updates ship in the same change

Dropping the "catalyst-field-schema (planned, when it exists)" fallback paragraphs in
handler-composer is a coupled edit — those fallbacks only become stale once this skill lands.

**Rationale**: same bundling logic as the handler-composer-skill change (which included
review-module refactor): two coupled changes in separate changes would create an intermediate state
where handler-composer references a skill that doesn't yet exist. Atomic consistency.

**Alternatives considered**:

- Separate "handler-composer-cross-ref-update" change. Rejected: overhead for a ~4-line net edit in
  4 files.
- Skip the update, leave the fallbacks in place. Rejected: the fallbacks are misleading once the
  skill is real; the condition "when it exists" becomes permanently-true and the prose reads
  awkwardly.

## Risks / Trade-offs

- **[Risk]** field-schema gets out of sync with `@aurorajs.dev/core-back` if the runtime evolves
  (new type handler added, `rules` semantics change). **→ Mitigation**: the skill anchors on real
  runtime code paths; when core-back updates, a skill review is needed. `catalyst-review-module`
  should flag the skill for re-verification on core-back version bumps.
- **[Risk]** Operator examples are synthesized (no real backend anchor today). The AI might read
  them as canonical patterns when they're forward-looking. **→ Mitigation**: each synthesized
  example carries an explicit "synthesized — update when first real usage lands" tag; a
  reconciliation task in this change's tasks.md is deferred to a future change (when first real
  usage lands).
- **[Risk]** The security gap documentation creates false confidence ("I read the skill, I'm safe").
  **→ Mitigation**: the anti-pattern bullet is explicit, the SPEC-07 cross-reference signals
  "pending fix", and the workaround is prescribed in concrete steps (manual format call, or avoid
  `include`). The wording avoids the "read this and you're safe" tone.
- **[Trade-off]** Not fixing SPEC-07 in this change means the skill ships with a known-gap section
  that will linger until the upstream fix lands. **→ Acceptance**: the gap is cross-repo (requires
  `@aurorajs.dev/core-back` source edits) and deserves its own exploration + proposal; bundling it
  here would dilute the skill's scope and delay its landing.

## Migration Plan

Strictly additive change + small edits in 4 already-existing handler-composer files + 1 row in
`backend/CLAUDE.md` + 1 regenerated `REGISTRY.md`. No runtime rollback is needed. If the skill
proves misleading, it can be edited in place or the auto-invoke row removed from `CLAUDE.md`
(de-invokes on next load). If the handler-composer cross-ref updates cause an unexpected effect,
reverting those 4 file edits restores the prior "fallback" wording.

## Open Questions

- Does the skill need a third reference specifically for the 16 type handlers' per-type semantics
  (e.g., `type-handlers-catalog.md`)? Deferred: `field-schema-and-decorators.md` already covers
  per-type semantics inline; a separate reference would fragment without clear trigger boundary.
  Re-evaluate if the per-type section grows past ~4KB.
- Should the skill include a "forward-compatibility" note on custom type handlers (adding a new type
  not in the 16)? Deferred: no evidence this is a pattern today. Add if/when a custom type handler
  is registered in a catalyst module.
- When does the `@Sanitize` alone section get a real anchor? Track in a later change when the first
  write-only flow appears in the codebase.
