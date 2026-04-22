## Context

The backend's `.claude/skills/` folder is asymmetric relative to the frontend's. Frontend has nine
skills, each with a scoped trigger — form composition, data tables, i18n, component stories, layout,
data layer, project structure, component catalog, review module. Backend has two, both about
navigating or auditing existing code; neither about writing new code. The gap shows in every
implementation session: Claude Code, lacking a canonical reference for catalyst handlers, invents
structure or drags CQRS residue (`@CommandHandler`, `ICommandBus`, Value Objects,
`aggregate.commit()`) from training data that catalyst no longer uses.

The legacy `aurora/backend/.claude/skills/aurora-development/` skill (six files, ~30KB) covered this
gap in the previous project. A section-by-section diff against catalyst's real `iam/tag` code
established three facts: (1) `value-objects.md` is fully obsolete — catalyst replaced Value Objects
with declarative `FieldSchema`; (2) `nestjs-components.md` is ~95% copy-paste reusable but belongs
in a separate future skill (`catalyst-nestjs-primitives`); (3) the three central files (SKILL.md,
handlers.md, patterns.md) require rewriting against catalyst's vocabulary — `@Injectable()` +
`main()`, the `@ApplySchema` / `@EmitEvent` / `@Format` decorators, direct handler-to-handler calls
without a CommandBus intermediary.

The frontend validated a decomposition philosophy: rather than a monolithic "catalyst-development",
each task gets a trigger-scoped skill. This change applies that philosophy to the backend, starting
with the highest-impact piece (handler composition) and deferring the rest to follow-up changes.

## Goals / Non-Goals

**Goals:**

- Give Claude Code a canonical reference for composing each of the five handler archetypes (create,
  update, read, delete, custom domain operation) in catalyst backend.
- Eliminate recurring AI errors: CommandBus imports, Value Object construction, TS preservation
  markers that the engine does not parse.
- Document catalyst's declarative decorators (`@ApplySchema`, `@EmitEvent`, `@Format`, `@Auth`,
  `@Timezone`, `@Auditing`) with examples anchored to real handlers.
- Keep the skill stable against churn: anchored examples live in generated files that change
  infrequently.
- Bring `catalyst-review-module` into coherence: remove dead references, integrate the new skill
  into its audit flow.

**Non-Goals:**

- Documenting how FieldSchemas are defined, how `@ApplySchema` validates internally, or the
  `Obj.diff()` helper's contract — that belongs to the future `catalyst-field-schema` skill.
- Documenting guards, interceptors, pipes, filters, or custom decorators — that belongs to the
  future `catalyst-nestjs-primitives` skill.
- Documenting unit or e2e testing of handlers/services — that belongs to the future
  `catalyst-backend-testing` skill.
- Teaching NestJS or CQRS fundamentals.
- Including AUDIT mode; audit stays centralized in `catalyst-review-module` at module granularity.
- Writing runtime code.

## Decisions

### Decision 1: Decomposition into multiple specialized skills, not a monolithic port

The aurora-development skill decomposes into at least four catalyst skills:
`catalyst-handler-composer` (this change), `catalyst-field-schema`, `catalyst-nestjs-primitives`,
`catalyst-backend-testing`. This change ships only the first.

**Rationale**: the frontend already validated that trigger-scoped skills outperform monolithic ones.
A generic "catalyst-development" would auto-invoke on disparate contexts (writing a handler, a
guard, a test) and the AI would not know which sub-section to consult. Decomposition gives each
skill a short pre-flight checklist and a precise trigger.

**Alternatives considered**:

- Monolithic `catalyst-development` port. Rejected: recreates the indistinguishable-trigger problem
  and breaks with the frontend philosophy already consolidated.
- Finer decomposition (separate `create-handler-composer` vs `update-handler-composer`). Rejected:
  the five archetypes share base architecture, the trigger is uniform (editing any `*.handler.ts`),
  and splitting by operation would force the AI to consult an index first. A routing `SKILL.md` +
  per-archetype references is cleaner.

### Decision 2: COMPOSE only; audit stays in review-module

The frontend's `catalyst-form-composer-auditor` has two modes (COMPOSE + AUDIT with three parallel
judges). This handler-composer has only COMPOSE.

**Rationale**: `catalyst-review-module` already audits modules in backend and its granularity is
superior — it audits cross-handler coherence, not just a single handler. Duplicating audit
capability at handler-individual granularity creates two paths for the same question ("is this
handler correct?") with no clear differentiator. Centralizing audit in review-module, and keeping
handler-composer focused on generation, simplifies the AI's choice.

**Alternatives considered**:

- COMPOSE + AUDIT like the frontend counterpart. Rejected due to overlap with review-module.
- Move handler audit entirely into handler-composer. Rejected: review-module audits more than
  handlers (services, resolvers, controllers, DTOs); slicing its responsibility has no payoff.

### Decision 3: Five references, not a monolithic SKILL.md

`SKILL.md` is a router (~5–6KB); the five references concentrate per-archetype code and rules
(~2–3KB each).

**Rationale**: a 15KB SKILL.md buries archetype-specific patterns. The legacy aurora-development
frontend skill used this shape (SKILL.md + per-archetype references) and was the only skill with a
blocking pre-flight checklist — the pattern demonstrably worked. Splitting also simplifies
maintenance: when an archetype evolves, only one file changes.

**Alternatives considered**:

- Monolithic SKILL.md. Rejected: cognitive overload; specific patterns get lost.
- SKILL.md + single reference with all archetypes. Rejected: same cognitive overload concentrated in
  the reference instead of the SKILL.md.

### Decision 4: Do not document TypeScript preservation markers

The legacy skill dedicated sections to `/* #region AI-generated code */` markers. This skill does
NOT document TS preservation markers.

**Rationale**: the `preservation-regions` change (archived 2026-04-18) implemented preservation
regions only for HTML (`<!-- #region AURORA:<NAME>-START -->`). TypeScript support was explicitly
deferred. Documenting a TS marker while the engine does not parse it creates false safety: the AI
inserts a marker that regeneration ignores, so the custom block is lost on next regen. Silence is
better than a misleading directive. When a future change lands TS parser support, the skill updates
accordingly.

**Alternatives considered**:

- Document the marker as "convention in waiting". Rejected: the AI would use it believing it is
  active.

### Decision 5: Anchor examples in `iam/tag`

All five references draw their code examples from real handlers in the `iam/tag` module.

**Rationale**: already established as canon by `catalyst-data-layer/references/known-patterns.md`.
The AI recognizes the module, examples compile, and if the module is regenerated the examples can be
reverified against disk. Invented names (`BookHandler`, `OrderHandler`) drift from the real
framework contract and drop specific catalyst details (package names, import paths, naming
conventions).

**Alternatives considered**:

- Generic example names. Rejected: specific details vanish.
- Multiple anchor modules. Rejected for v1: adds variety but complicates the skill. One proven
  module is enough.

### Decision 6: Refactor review-module in the same change

Editing `catalyst-review-module/SKILL.md` ships in this change, not a separate one.

**Rationale**: the two tasks are coupled — the new reference to handler-composer only makes sense
when handler-composer exists, and removing stale references is a natural pairing with adding the new
one. Packaging them together avoids an intermediate state where review-module references a skill
that has not yet shipped. The edit is small (~20 lines) and additive.

**Alternatives considered**:

- Separate "review-module refs cleanup" change. Rejected: overhead of a ~2-line change.
- Leave review-module alone. Rejected: known dead references remain and the new skill integration is
  deferred.

### Decision 7: Step 0 — CLI-First Gate precedes everything else in SKILL.md

`SKILL.md` begins with a hard gate that asks "should the AI be writing a file at all?" before any
archetype routing. The gate has three branches: standard CRUD (fix YAML `operations` /
`excludedOperations` / `excludedFiles` + `catalyst load`), custom endpoint (declare in
`additionalApis` + `catalyst load` + refine the scaffold), hand-write from scratch (STOP — almost
always wrong, surface the user).

**Rationale**: the original v1 of the skill implicitly assumed the handler file existed on disk and
routed the AI by filename pattern. That assumption is wrong for two common cases: (a) the AI wants
to add a new CRUD operation that the YAML currently excludes; (b) the AI wants a custom endpoint for
a domain-specific action. In both cases, the correct move is not to write a file but to edit the
YAML and regenerate. Without the gate, the AI hand-writes files the CLI would produce, duplicating
work, drifting from the generator, and breaking on the next regeneration because the integrity hash
mismatches. Catalyst is CLI-first; the skill must be CLI-first too. This decision was identified
during the mid-implementation audit.

**Alternatives considered**:

- Mention the CLI-first principle in passing inside "When to Use" or as an anti-pattern. Rejected:
  the AI has to stumble into the anti-pattern section to discover a rule that should fire at step 0.
  The decision tree has to be visually inescapable.
- Require an explicit `/opsx:propose` every time the AI wants to touch a handler. Rejected: too
  heavy-handed. The gate is informational, not procedural.

### Decision 8: `additionalApis` has its own dedicated reference, not a folded section

Custom domain operations declared in `additionalApis` get their own reference file
(`additional-apis-workflow.md`), separate from the CRUD archetypes. This replaces the original
`custom-domain-operation.md` which merely described "filling the TODO body" in isolation.

**Rationale**: the audit revealed that the `additionalApis` workflow spans three coordinated files
(controller + resolver + handler) AND five refinement phases (payload type, auth permission, return
type, service injection, business logic) — each with mutation vs query branches, conditional on
`hasTenant` / `hasAuditing` / i18n flags. Attempting to describe this as one section of a larger
"custom operation" file under-sells its complexity and hides the file-coordinated nature of the
work. A standalone reference lets the AI read exactly the workflow it needs, with anchored CLI
template fragments showing the exact defaults to refine.

**Alternatives considered**:

- Keep `custom-domain-operation.md` and add an `additional-apis-workflow.md` alongside it. Rejected:
  overlap and ambiguity — the AI would not know which one to read for a custom op, and they would
  drift. Consolidating into one authoritative workflow file is cleaner.
- Fold `additionalApis` into each CRUD reference ("if the operation is a custom write, see…").
  Rejected: `additionalApis` is cross-cutting (may be mutation or query, may or may not use tenancy,
  may or may not have `@Auditing`). Splitting it across the four CRUD references would fragment the
  mental model.

## Risks / Trade-offs

- **[Risk]** Three future skills (`catalyst-field-schema`, `catalyst-nestjs-primitives`,
  `catalyst-backend-testing`) never ship, leaving conditional cross-references dangling. **→
  Mitigation**: v1 of `SKILL.md` phrases cross-references conditionally ("For `@ApplySchema` details
  see `catalyst-field-schema` when it exists; otherwise read the decorator source at `<path>`"). The
  skill does not instruct the AI to search for files that may not exist.

- **[Risk]** Anchored `iam/tag` examples go stale if the module is regenerated with new CLI
  patterns. **→ Mitigation**: the verification phase reconciles references against disk. Medium
  term, add a check to `catalyst-review-module` or a CI job.

- **[Trade-off]** COMPOSE-only leaves "is this individual handler correct?" uncovered at handler
  granularity. **→ Acceptance**: editing a poorly-written handler either goes through regeneration
  or a module-wide review; there is no real use case for auditing an isolated handler without its
  context.

- **[Risk]** The blocking pre-flight checklist creates friction if the AI hits cases outside the
  five archetypes. **→ Mitigation**: `custom-domain-operation.md` is the escape hatch for any
  non-CRUD handler; references start with an explicit "When this applies" section so the AI detects
  mismatches quickly.

## Migration Plan

Strictly additive change + a ~20-line edit in one existing file. No runtime rollback is needed. If
the skill proves misleading, it can be edited in place or the auto-invoke row removed from
`CLAUDE.md` (de-invokes on next load). If the review-module edit causes an unexpected effect,
reverting that single file restores the prior state (a stale reference that nobody was actively
relying on).

## Open Questions

- Does `custom-domain-operation.md` warrant a handler-to-handler call example (one handler invoking
  another's `main()` with forwarded `HandlerMeta`)? Deferred until the first real case appears in
  `iam/tag` or `o-auth`.
- Should `catalyst-review-module` automatically verify that anchored skill examples still match
  disk? Candidate for a later change; for now the verification is manual (last task phase).
- Does registering in `REGISTRY.md` require a new "Backend Composition" category, or does it fit
  under an existing one? Decided at regeneration time via `catalyst-update-skill-registry`; if a new
  category emerges, document the choice there.
