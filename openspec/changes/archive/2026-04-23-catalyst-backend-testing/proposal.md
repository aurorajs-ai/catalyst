## Why

This change closes the `aurora-development` decomposition roadmap (4 of 4). Three shipped skills
(`catalyst-handler-composer`, `catalyst-field-schema`, `catalyst-nestjs-primitives`) all reference
`catalyst-backend-testing` conditionally. Landing the skill closes those fallbacks and gives the AI
a starting point for writing tests in catalyst backend.

This is the **most radical reframe** of the four-skill decomposition. Every previous skill had real
catalyst code to anchor against (20+ handlers, 14 field-schemas, 3 primitives).
`catalyst-backend-testing` has ZERO production test code to anchor against — only two NestJS CLI
starter files (`app.controller.spec.ts`, `app.e2e-spec.ts`) that are not catalyst-specific. The CLI
has a `--tests` flag but it is a silent no-op today (the function `generateTestingFiles()` in
`aurora-catalyst-cli/src/generator/handlers/back.handler.ts` checks for a templates directory that
does not exist). Aurora-old's `testing.md` (40 lines) uses CQRS `execute(command)` that catalyst
does not use; porting is not viable.

Therefore this skill is explicitly a **starting point**: it establishes the first testing
conventions for catalyst backend via synthesized examples anchored on real handler shapes
(`IamCreateTagHandler`, `IamFindTagByIdHandler`), clearly labeled as synthesized. The tradeoff is
accepted because (a) closing three conditional cross-refs is worth the softness, (b) the
decorator-fires-in-TestingModule insight is real catalyst-specific knowledge that only lives in this
skill, and (c) when the first real test lands the skill can be reconciled against it.

The critical catalyst-specific insight this skill exists to document: **`@ApplySchema` / `@Format` /
`@Sanitize` / `@EmitEvent` decorators fire in every `handler.main()` invocation, including inside
`TestingModule`**. Verified by reading
`@aurorajs.dev/core-back/dist/modules/type-handlers/decorators/apply-schema.decorator.js`: the
decorators use `applyDecorators(...)` over `descriptor.value`, so they wrap the method at call time.
Consequence: a test calling `handler.main({ password: 'plain' }, meta)` against a handler with
`@ApplySchema(IamUserFieldSchema)` will have the password bcrypt-hashed BEFORE reaching the service
mock; the service mock receives the hash, not the plaintext. Nothing in the ecosystem documents
this.

## What Changes

- Create a new skill `catalyst-backend-testing` at
  `backend/.claude/skills/catalyst-backend-testing/` with **one file only** — `SKILL.md`, ~5KB. No
  `references/` subdirectory. The slim-hybrid shape reflects the honest scope: the content is
  forward-looking and small enough that fragmenting it into multiple files would over-promise
  structure the content does not yet warrant.
- Open the SKILL.md with an explicit `⚠ Starting point` disclaimer stating that catalyst has no
  production tests today and every example is SYNTHESIZED against real handler shapes. Every
  synthesized code snippet opens with `// SYNTHESIZED — reconcile when the first real test lands` so
  the AI does not treat them as canonical.
- Include a **Step 0 — Testing conventions gate** that acknowledges the convention is being
  ESTABLISHED now: most test-writing tasks today fall in the "follow this skill's template" or
  "coordinate with the team" branches rather than "copy an existing \*.spec.ts" (which barely
  exists) or "use the CLI scaffold" (which is a no-op).
- Document the decorator-fires-in-TestingModule gotcha as the skill's central insight, citing the
  apply-schema decorator source as evidence. Cover write handlers (IamCreateTagHandler-anchored
  template), read handlers (IamFindTagByIdHandler-anchored template), dual-context guard tests
  (cross-ref to `catalyst-nestjs-primitives`), e2e supertest patterns (REST + GraphQL), and the
  seeds-as-testing-utilities pattern for @Auth-protected endpoints.
- Update the three already-archived backend skills (`catalyst-handler-composer`,
  `catalyst-field-schema`, `catalyst-nestjs-primitives`) to drop their conditional fallbacks to
  `catalyst-backend-testing`. After this change, the backend skill set has ZERO conditional
  cross-references.
- Register the new skill in `backend/CLAUDE.md` auto-invoke table and under the existing
  **Application Layer** subcategory of `.claude/skills/REGISTRY.md` (no new subcategory).

## Capabilities

### New Capabilities

- `catalyst-backend-testing`: the AI-facing skill that establishes the FIRST testing conventions for
  catalyst backend — forward-looking synthesized templates (unit tests for write and read handlers,
  dual-context guard tests, e2e supertest REST + GraphQL, seeds as testing utilities) plus the
  decorator-fires-in-TestingModule catalyst-specific insight.

### Modified Capabilities

<!-- No baseline capability spec is modified via delta. handler-composer, field-schema, and nestjs-primitives baselines don't constrain cross-reference wording, so updating their internal cross-refs is a file edit captured in tasks.md, not a spec-delta change. -->

## Impact

- **Files created**:
  - `backend/.claude/skills/catalyst-backend-testing/SKILL.md` (only file — no references
    subdirectory)
- **Files modified**:
  - `backend/.claude/skills/catalyst-handler-composer/SKILL.md` — Cross-references section:
    `catalyst-backend-testing` bullet becomes unconditional
  - `backend/.claude/skills/catalyst-field-schema/SKILL.md` — same unconditional conversion
  - `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` — same unconditional conversion
  - `backend/CLAUDE.md` — auto-invoke row + Project Skills Index one-liner
  - `.claude/skills/REGISTRY.md` — new entry under Application Layer (no new subcategory)
- **Files NOT modified** (scope boundary):
  - `aurora-catalyst-cli/ROADMAP.md` — no roadmap impact; the CLI `--tests` flag stays a no-op until
    someone lands test-generation templates in a separate CLI change.
  - `@aurorajs.dev/core-back` — upstream; out of scope.
- **Dependencies**: none blocking. All three earlier backend skills are archived; their cross-ref
  updates are edits to existing files.
- **No runtime code changes**. Documentation + skill only.
