## Context

Testing is the fourth and last skill in the `aurora-development` decomposition roadmap. Three
shipped skills (`catalyst-handler-composer` 2026-04-22, `catalyst-field-schema` 2026-04-23,
`catalyst-nestjs-primitives` 2026-04-23) each reference `catalyst-backend-testing` conditionally.
This change closes those fallbacks and completes the decomposition (4 of 4).

The reality of testing in catalyst is radically different from the other three skills' domains:

- **No production test code anchors exist**. An inventory of `backend/src/` and `backend/test/` at
  proposal time shows exactly 2 `.spec.ts` files: `app.controller.spec.ts` and `app.e2e-spec.ts`.
  Both are NestJS CLI starters ("Hello World!" assertion) not catalyst-specific. Zero `*.spec.ts`
  files exist for any module (`iam/tag`, `iam/user`, `library/book`, etc.).
- **The CLI `--tests` flag is a silent no-op today**. The `generateTestingFiles()` function in
  `aurora-catalyst-cli/src/generator/handlers/back.handler.ts` checks for `templates/backend/test/`
  (does not exist) and returns silently. No spec templates exist in the CLI.
- **Aurora-old `testing.md` is not portable**. 40 lines of CQRS `execute(command)` testing that
  catalyst does not use. Porting would propagate obsolete patterns.

Against this emptiness, one catalyst-specific insight is concrete and confirmed by reading source:
`@ApplySchema` / `@Format` / `@Sanitize` / `@EmitEvent` are MethodDecorators that wrap
`descriptor.value` and fire on every `handler.main(...)` invocation, including inside
`TestingModule`. Tests that do not account for this behavior fail or produce surprising results
(password bcrypt-hashed before reaching service mock; `@Format` masking password on return;
`@EmitEvent` needing an `EventEmitter2` provider in the test module).

Two concrete anchors for synthesized examples exist: `IamCreateTagHandler` (write handler with
`@EmitEvent` + `@ApplySchema`) and `IamFindTagByIdHandler` (read handler with `@Format` +
`NotFoundException`). Both are the same handlers `catalyst-handler-composer` anchors on, which
preserves cross-skill coherence and gives the future developer a cheap reconciliation path: when the
first real test lands against these handlers, this skill's synthesized shape is already aligned.

The seeds (`iam.seed.ts`, `library.seed.ts`, `o-auth.seed.ts`) are the only concrete testing utility
catalyst offers today. They export `permissions[]`, `boundedContexts[]`, `roles[]` arrays that must
be loaded into the test database before `@Auth('iam.tag.create')`-protected endpoints can be
exercised — the `AuthorizationPermissionsGuard` reads `user.dPermissions.all` at guard time, and
without seeded permissions no authenticated account holds the required permission strings.

## Goals / Non-Goals

**Goals:**

- Give Claude Code a canonical starting point for writing tests in catalyst backend, honest about
  the forward-looking nature of the content.
- Document the decorator-fires-in-TestingModule gotcha — the one catalyst-specific testing insight
  verified in source — prominently enough that the AI cannot miss it.
- Provide synthesized unit-test templates for the two canonical handler archetypes (write:
  IamCreateTagHandler; read: IamFindTagByIdHandler) using the same anchor handlers as
  `catalyst-handler-composer` for cross-skill coherence.
- Provide short pointers for dual-context guard testing (cross-ref to `catalyst-nestjs-primitives`)
  and e2e supertest patterns (REST + GraphQL).
- Document the seeds-as-testing-utilities pattern since seeds are the only concrete testing utility
  catalyst has today.
- Close the three conditional cross-references in `catalyst-handler-composer`,
  `catalyst-field-schema`, and `catalyst-nestjs-primitives`, completing the backend skill
  decomposition.

**Non-Goals:**

- Documenting existing conventions. There are no production tests to document; the skill is
  establishing conventions, not describing them.
- Coverage tooling, CI integration, mutation testing, property-based testing, snapshot testing.
  These are advanced concerns out of scope for a starting-point skill.
- Testing upstream decorators or `@nestjs/testing` internals. Those are maintained upstream;
  catalyst tests consume them, they don't test them.
- Integration testing with a real database. That's a separate concern that may deserve its own
  future skill once patterns emerge.
- Testing `catalyst-cli`-generated output. That's the generator's responsibility.
- Writing tests for existing modules. That's an ongoing engineering effort outside this skill's
  scope.

## Decisions

### Decision 1: Forward-looking starting point, not documentation of existing conventions

Catalyst has no production test code to anchor against. This skill's content is 95% synthesized. The
user explicitly endorsed this framing: "necesito un punto para empezar a construir testing, después
la iremos puliendo con ejemplos ya claros".

**Rationale**: deferring the skill until real tests land would leave three conditional cross-refs
dangling indefinitely and the decorator-fires-in-TestingModule insight undocumented. A
starting-point skill with honest disclaimers ships value now, and the slim hybrid shape (one file,
~5KB) makes reconciliation cheap when real tests land.

**Alternatives considered**:

- **Defer the skill entirely**. Rejected: leaves three conditional cross-refs hanging with no
  resolution path, and the decorator insight never gets written down.
- **Write a comprehensive skill with references**. Rejected: over-promises structure for content
  that is mostly synthesized. A 5-file skill implies 5 mature patterns; we have 1 mature insight
  (the decorator gotcha) and 4 synthesized templates.

### Decision 2: Slim hybrid — one SKILL.md file, no references subdirectory

The skill is ~5KB total. Everything lives in SKILL.md: prologue disclaimer, Step 0 gate, decorator
gotcha, write-handler template, read-handler template, guard-test pointer, e2e snippets, seeds
section, anti-patterns, cross-refs.

**Rationale**: fragmenting synthesized content into multiple reference files would mislead the AI
into believing each file represents a mature pattern. A single file makes the starting-point status
visually obvious and minimizes surface area for future reconciliation. When real tests land and
patterns diverge or expand, `references/` can be added in a future change.

**Alternatives considered**:

- **Split into `unit-tests.md` + `e2e-tests.md` references** (the shape `catalyst-field-schema`
  uses). Rejected: the synthesized content does not justify the structure. Prefer one honest file
  over two over-promised ones.

### Decision 3: Anchor all synthesized examples on IamCreateTagHandler and IamFindTagByIdHandler

These are the same handlers `catalyst-handler-composer`'s references anchor on.

**Rationale**: cross-skill coherence. The AI sees the same handler across multiple skills (composer
explains how to write it, field-schema explains the decorators it uses, nestjs-primitives explains
the guard protecting its endpoint, backend-testing explains how to test it). The first real test
developer can copy the skill's synthesized shape directly against the real handler with minimal
reshaping.

**Alternatives considered**:

- Anchor on a user-fascia handler (IamCreateUserHandler) to illustrate password bcrypt sanitize
  effects more vividly. Rejected: IamUser doesn't have a simple create-via-input handler visible;
  user creation in catalyst goes through OAuth / registration flows. Stick with tag for consistency;
  note the password effect as a caveat in the write-handler template.
- Invent a handler (e.g., `MarketOrderCreateHandler`). Rejected: drifts from the cross-skill anchor
  convention established in the three previous skills.

### Decision 4: Decorator-fires-in-TestingModule is THE central insight

Everything else in the skill is scaffolding around this one catalyst-specific discovery. A
test-templates-only skill without it would offer no more value than NestJS/Jest upstream docs.

**Rationale**: the finding is concrete (verified by reading `apply-schema.decorator.js` source),
non-obvious (NestJS docs don't discuss it because it's a consequence of catalyst's decorator
composition, not of NestJS itself), and consequential (tests fail or pass incorrectly without
accounting for it). The skill highlights this insight in a dedicated section right after the Step 0
gate and carries it through every handler-test template as a "note".

**Alternatives considered**:

- Bury the insight inside the write-handler template. Rejected: AI scanning the skill may skip
  templates and miss the insight. Promote to a first-class section.

### Decision 5: Seeds-as-testing-utilities kept concrete, not synthesized

Unlike everything else in the skill, the seeds section is concrete: `iam.seed.ts` and siblings exist
on disk, export specific arrays, and have a real purpose in e2e tests (seeding permissions +
accounts with matching `dPermissions.all` before exercising `@Auth('<permission>')`-protected
endpoints).

**Rationale**: seeds are the ONE existing testing utility catalyst ships today. Documenting them is
not forward-looking — it's describing what's already there. The section anchors on the real seed
files and their real exports.

**Alternatives considered**:

- Push seeds to a cross-reference in `catalyst-handler-composer` or `catalyst-project-structure`.
  Rejected: seeds are a testing concern specifically; they're relevant in this skill's scope.

### Decision 6: Step 0 is an ESTABLISHING gate, not a reuse-first gate

Unlike the three previous skills' Step 0 gates (CLI-first for handler-composer and field-schema;
reuse-first for nestjs-primitives), catalyst-backend-testing's Step 0 acknowledges the convention is
being established NOW. Its branches funnel most tasks to the skill's templates (branch 3: "follow
the template below") or to team coordination (branch 4: "STOP, you're establishing a new
convention") rather than to existing patterns (branches 1-2 are empty or sparse today).

**Rationale**: honesty about the current state. When real tests land, branch 1 ("copy a similar
\*.spec.ts") becomes the dominant path. Until then, most test-writing tasks are establishment work,
and the gate should prompt the AI to acknowledge that.

**Alternatives considered**:

- Mirror the CLI-first gate pattern from handler-composer and field-schema. Rejected: tests are not
  CLI-generated in catalyst today, and the CLI flag is a no-op; mimicking the CLI-first framing
  would mislead.

### Decision 7: This change closes ALL remaining conditional backend cross-refs

After archival: zero conditional fallbacks in the backend skill set. The 4-skill decomposition of
aurora-old `aurora-development` is complete.

**Rationale**: coherence. Conditional fallbacks are a sign that the ecosystem is still in flight.
Closing them signals the decomposition has landed. Future refinement of this skill (when real tests
exist) happens via new changes that update the baseline spec, not by editing conditional fallbacks
back in.

**Alternatives considered**:

- Leave one conditional fallback (to a future "catalyst-backend-integration-testing" skill that does
  not exist in the roadmap today). Rejected: no such skill is planned; inventing a conditional
  fallback is premature.

## Risks / Trade-offs

- **[Risk]** Synthesized examples diverge from the first real test when it lands, leading to skill
  staleness or confusion. **→ Mitigation**: every synthesized example opens with a
  `// SYNTHESIZED — reconcile when the first real test lands` comment. The skill explicitly
  acknowledges its starting-point status in the prologue. A follow-up change is expected once real
  tests exist; the skill's slim shape (one file, ~5KB) makes reconciliation cheap.
- **[Risk]** The decorator-fires-in-TestingModule insight ages if upstream `@aurorajs.dev/core-back`
  changes the decorator implementation (e.g., moves from `applyDecorators(...)` to a metadata-only
  pattern that bypasses descriptor wrapping). **→ Mitigation**: the section anchors on the current
  `apply-schema.decorator.js` source and cites the exact wrapping shape; when upstream changes, the
  skill flags for update via `catalyst-review-module` audits.
- **[Risk]** The AI uses the synthesized examples verbatim without reconciling against real tests
  that eventually land. **→ Mitigation**: Step 0 gate's branch 1 ("does a similar \*.spec.ts
  exist?") forces the AI to check disk before copying from the skill. When real tests land, branch 1
  activates; the skill's templates become fallback rather than primary.
- **[Trade-off]** This starting-point skill is softer than the other three in the decomposition
  (handler-composer, field-schema, nestjs-primitives all anchor on real code). The tradeoff is
  accepted because: (a) closing three conditional cross-refs is worth the softness; (b) the
  decorator gotcha is real catalyst-specific knowledge that only lives here; (c) the user explicitly
  endorsed the soft starting-point framing.

## Migration Plan

Strictly additive change + three small edits in already-archived skill files + one row in
`backend/CLAUDE.md` + one entry in `REGISTRY.md`. No runtime rollback needed. If the skill proves
misleading, edit in place or remove the auto-invoke row from `CLAUDE.md` (de-invokes on next load).
The slim single-file shape makes any future rewrite cheap.

## Open Questions

- When the first real test lands (likely in a future change that adds tests to an existing module),
  should this skill's synthesized examples be replaced by references to the real tests, or should
  the skill retain the synthesized examples as "minimal templates" alongside references to real
  examples? Deferred: decide when the first real test lands; the slim file shape supports either
  direction.
- Should a future iteration add an `integration-tests.md` reference for database-backed tests (using
  seeded entities vs mocked repositories)? Deferred: no demand signal today; re-evaluate when the
  first integration test lands.
- Does the `--tests` flag in the CLI deserve a companion change to actually generate test scaffolds?
  Noted in the CLI ROADMAP as a possible future SPEC; not this change's responsibility.
