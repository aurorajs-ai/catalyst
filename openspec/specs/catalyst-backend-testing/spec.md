# catalyst-backend-testing Specification

## Purpose
TBD - created by archiving change catalyst-backend-testing. Update Purpose after archive.
## Requirements
### Requirement: Skill exists with canonical metadata

A skill SHALL exist at `backend/.claude/skills/catalyst-backend-testing/SKILL.md` with YAML
frontmatter including `name: catalyst-backend-testing`, a `description` field listing explicit
trigger phrases (writing unit or e2e tests in the catalyst backend; `TestingModule` setup for a
handler, service, guard, or resolver; faking `HandlerMeta`; mocking `EventEmitter2` for `@EmitEvent`
handlers; dual-context guard tests; supertest REST + GraphQL e2e; seed utilities for
`@Auth`-protected endpoint tests), and the standard `license: MIT` plus `metadata.author: aurora`
fields used by the other project skills.

#### Scenario: Skill frontmatter resolves

- **WHEN** the skill file is read by Claude Code's skill loader
- **THEN** the `name` field resolves to `catalyst-backend-testing`
- **AND** the `description` field includes explicit trigger phrases ("unit test", "e2e test",
  "TestingModule", "HandlerMeta", "supertest", "dPermissions.all seed", "dual-context guard")
- **AND** the frontmatter shape matches the one used by `catalyst-handler-composer`,
  `catalyst-field-schema`, and `catalyst-nestjs-primitives`

### Requirement: SKILL.md opens with a Starting point disclaimer

The body of `SKILL.md` MUST open (before the Step 0 gate and before any template) with an explicit
disclaimer stating that catalyst has no production tests for its modules today, that this skill
establishes the FIRST conventions, and that every code example is SYNTHESIZED against real handler
shapes rather than copied from a real test. The disclaimer MUST direct the reader to reconcile
examples against the first real test when it lands.

#### Scenario: AI reads the SKILL.md

- **WHEN** Claude Code loads the SKILL.md for the first time in a conversation
- **THEN** the disclaimer is visible at the top of the body (before any section header other than
  the frontmatter)
- **AND** the disclaimer names the two NestJS CLI starter files as the only existing `.spec.ts`
  files in catalyst
- **AND** the disclaimer sets the expectation that templates below are synthesized, not canonical

### Requirement: SKILL.md opens with a Step 0 — Testing conventions gate

The body of `SKILL.md` MUST contain a "Step 0 — Testing conventions gate" section that appears after
the disclaimer and before any template. The gate MUST route every test-writing task through a
four-branch decision tree:

1. **Does a similar `*.spec.ts` already exist?** → copy its shape (sparse today; only AppController
   spec exists).
2. **Does the CLI `--tests` flag scaffold one?** → use the scaffold (the flag is a no-op today; this
   branch activates when templates land in the CLI).
3. **Is this a pattern covered by this skill's templates?** → follow the template below.
4. **None of the above?** → STOP and coordinate with the team because a new convention is being
   established.

The section MUST explain that the gate is an ESTABLISHING gate (unlike the CLI-first and reuse-first
gates in other backend skills), reflecting that catalyst testing conventions are being set up in
this skill rather than documented from existing practice.

#### Scenario: AI asked to test a handler when no similar \*.spec.ts exists

- **WHEN** the AI is asked to write the first test for a module like `iam/tag` and no similar
  `.spec.ts` exists on disk
- **THEN** Step 0 routes the AI past branches 1 and 2 (no existing spec, CLI flag no-op)
- **AND** Step 0 directs the AI to branch 3 (follow the skill's write-handler or read-handler
  template) or branch 4 (coordinate with the team if the pattern is not covered)

### Requirement: SKILL.md documents the decorator-fires-in-TestingModule gotcha

The body of `SKILL.md` MUST include a dedicated section that documents the catalyst-specific
behavior of `@ApplySchema`, `@Format`, `@Sanitize`, and `@EmitEvent` decorators under test. The
section MUST anchor on the real source at
`@aurorajs.dev/core-back/dist/modules/type-handlers/decorators/apply-schema.decorator.js` (which
shows `@ApplySchema` composes `@Format` + `@Sanitize` via `applyDecorators`) and MUST explain that
these decorators wrap `descriptor.value` and fire on every `handler.main(...)` invocation including
inside `TestingModule`.

The section MUST enumerate concrete consequences:

- Sanitize runs on write handlers: payload fields with `type: 'password'` get bcrypt-hashed before
  reaching the service mock.
- `@EmitEvent` requires `EventEmitter2` in the test module's providers; otherwise emission fails or
  leaks to a real event bus.
- `@Format` masks return values on read handlers: fields like `password` become `undefined` in the
  test assertion target.

#### Scenario: AI writes a write-handler test without accounting for sanitize

- **WHEN** the AI writes a test for a write handler with `@ApplySchema` that passes a raw payload
  and asserts on the service mock's call argument matching the raw payload
- **THEN** `SKILL.md` explains the sanitize runs first and the assertion will fail
- **AND** the skill prescribes either stubbing `bcrypt.hashSync` or asserting against the hashed
  form

#### Scenario: AI writes a handler test without mocking EventEmitter2

- **WHEN** the AI writes a test for a handler that uses `@EmitEvent` but forgets to add
  `EventEmitter2` to the providers list
- **THEN** `SKILL.md`'s decorator section warns about this and prescribes adding the mock

### Requirement: SKILL.md provides synthesized templates for the write and read handler archetypes

The body of `SKILL.md` MUST include two synthesized unit-test templates anchored on real catalyst
handlers:

- **Write-handler template** anchored on `IamCreateTagHandler` (which uses
  `@EmitEvent('iam.tag.created')` +
  `@ApplySchema({ schema: IamTagFieldSchema, operation: 'create' })` over
  `main(payload, handlerMeta?)`). The template MUST include a mocked `EventEmitter2`, mocked
  `IamCreateTagService`, mocked `IamFindTagByIdService`, a faked `HandlerMeta` with `timezone` (and no
  `repositoryOptions.auditing`, which no longer exists), and at least one assertion about each of: the service mock call, the
  event emitter emit, and the returned entity. The template MUST include a note explaining the
  password-sanitize caveat for entities that have `type: 'password'` fields (e.g., IamUser) even
  though IamTag does not.
- **Read-handler template** anchored on `IamFindTagByIdHandler` (which uses
  `@Format(IamTagFieldSchema)` over `main(id, constraint?, handlerMeta?)`). The template MUST
  include at least two test cases: the happy path (service returns an entity, handler returns it)
  and the `NotFoundException` path (service returns null, handler throws).

Both templates MUST open with a `// SYNTHESIZED — reconcile when the first real test lands` comment
to mark their starting-point status.

#### Scenario: AI composes a test for a catalyst write handler

- **WHEN** the AI reads the write-handler template to test a handler similar to
  `IamCreateTagHandler`
- **THEN** the template shows the `TestingModule.createTestingModule` setup with mocks for the event
  emitter and services
- **AND** the template demonstrates faking `HandlerMeta` with `timezone` only
- **AND** the template contains no `repositoryOptions.auditing`
- **AND** the template includes an assertion on the event emitter mock

#### Scenario: AI composes a test for a read handler that throws on missing

- **WHEN** the AI reads the read-handler template to test a handler similar to
  `IamFindTagByIdHandler`
- **THEN** the template shows the `NotFoundException` case (service returns null → handler throws)
- **AND** the happy-path test mocks the service to resolve an entity and asserts the handler returns
  it

### Requirement: SKILL.md covers dual-context guard testing and e2e supertest patterns

The body of `SKILL.md` MUST include a short section (a few paragraphs plus a minimal code snippet)
on testing a catalyst guard that overrides `getRequest()` for dual REST/GraphQL context. The section
MUST cross-reference `catalyst-nestjs-primitives` for the underlying pattern and explain that
testing the guard requires faking an `ExecutionContext` for both `http` and `graphql` context types.

The body MUST also include short e2e supertest snippets for both REST (POST to a resource route) and
GraphQL (POST to `/graphql` with a `{ query, variables }` body). Each snippet MUST acknowledge that
the authenticated account needs `dPermissions.all` populated with the permission the endpoint
requires via `@Auth`.

#### Scenario: AI writes a guard test

- **WHEN** the AI writes a test for a custom catalyst guard that extends the dual-context pattern
- **THEN** `SKILL.md`'s guard section directs the AI to fake an `ExecutionContext` for both `http`
  and `graphql` context types
- **AND** the section points to `catalyst-nestjs-primitives` for the underlying guard pattern

#### Scenario: AI writes an e2e test for a @Auth-protected endpoint

- **WHEN** the AI writes an e2e test for an `@Auth('iam.tag.create')`-protected endpoint using
  supertest
- **THEN** `SKILL.md`'s e2e section shows the supertest request shape (REST and GraphQL variants)
- **AND** the section highlights that the authenticated test account must have `dPermissions.all`
  including `iam.tag.create`

### Requirement: SKILL.md documents the seeds-as-testing-utilities pattern

The body of `SKILL.md` MUST include a section describing the existing seed files
(`backend/src/@app/iam/iam.seed.ts`, `backend/src/@app/library/library.seed.ts`,
`backend/src/@app/o-auth/o-auth.seed.ts`) as the only concrete testing utility catalyst offers
today. The section MUST explain the pattern "seed permissions + account with dPermissions.all → test
@Auth-protected endpoint" and MUST include at least one code snippet showing how a test loads seeded
permissions and constructs an authenticated account for e2e purposes.

#### Scenario: AI writes an e2e test that needs seeded permissions

- **WHEN** the AI writes an e2e test of an `@Auth`-protected endpoint and needs the authenticated
  account to hold the required permission
- **THEN** `SKILL.md`'s seeds section prescribes loading `iam.seed.ts` (or the relevant
  bounded-context seed) permissions into the test database before the request
- **AND** the section explains that the account's `dPermissions.all` must include the permission the
  `@Auth` decorator requires

### Requirement: Anti-patterns section names the six catalyst-backend-testing smells

The body of `SKILL.md` MUST contain an Anti-patterns section enumerating the following smells with
catalyst alternatives:

1. `handler.execute(...)` → catalyst handlers use `main()`, not `execute()`. Aurora-old CQRS pattern
   does not apply.
2. Testing `@ApplySchema` / `@Format` / `@EmitEvent` decorator internals → those are upstream
   (`@aurorajs.dev/core-back`); catalyst tests consume them, not test them.
3. Writing a handler test without `EventEmitter2` in the providers list when the handler uses
   `@EmitEvent` → the emit silently fails or errors.
4. Asserting against plaintext passwords in `createService.main` calls when the entity has
   `type: 'password'` → `@Sanitize` already hashed the payload; assert on hashed form or stub
   `bcrypt.hashSync`.
5. Asserting a `password` field is defined on a read handler's returned entity → `@Format` returned
   `undefined`.
6. Hardcoding `dPermissions.all` in test fixtures instead of using the seed pattern → drifts from
   the real permission seed as permissions evolve.

#### Scenario: AI about to use execute() instead of main()

- **WHEN** the AI is about to write `await handler.execute({ payload })` in a catalyst handler test
- **THEN** the Anti-patterns section names the smell and prescribes
  `await handler.main(payload, handlerMeta)` with the catalyst signature shape

#### Scenario: AI omits EventEmitter2 from providers

- **WHEN** the AI writes a test for a handler with `@EmitEvent` but does not add `EventEmitter2` to
  the `providers` list in `createTestingModule`
- **THEN** the Anti-patterns section flags smell #3 and prescribes adding a mocked `EventEmitter2`
  provider

### Requirement: Already-archived skill cross-references become unconditional

All three shipped backend skills MUST reference `catalyst-backend-testing` unconditionally wherever
they mention it, meaning `catalyst-handler-composer`, `catalyst-field-schema`, and
`catalyst-nestjs-primitives` each MUST drop any "(planned — not yet on disk)" or "until it exists,
consult existing \*.spec.ts" fallback paragraphs from their Cross-references section and replace
them with direct pointers to the new skill.

#### Scenario: handler-composer references testing

- **WHEN** `backend/.claude/skills/catalyst-handler-composer/SKILL.md` is scanned for
  `catalyst-backend-testing` mentions
- **THEN** every mention is unconditional (no "when it exists", no "planned", no "until it lands"
  qualifiers)

#### Scenario: field-schema references testing

- **WHEN** `backend/.claude/skills/catalyst-field-schema/SKILL.md` is scanned for
  `catalyst-backend-testing` mentions
- **THEN** every mention is unconditional

#### Scenario: nestjs-primitives references testing

- **WHEN** `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` is scanned for
  `catalyst-backend-testing` mentions
- **THEN** every mention is unconditional

### Requirement: Skill is registered in discovery artifacts under Application Layer

The skill MUST be registered in two places:

1. `backend/CLAUDE.md` — a new row in the "Skills (Auto-invoke based on context)" table with a
   trigger phrase covering unit + e2e testing, `TestingModule`, `HandlerMeta` faking, dual-context
   guard tests, supertest, and seed utilities, plus the file path. The Project Skills Index
   one-liner at the bottom MUST list `skills/catalyst-backend-testing:{SKILL.md}` (no references
   subdirectory).
2. `.claude/skills/REGISTRY.md` — a new entry under the existing **Application Layer** subcategory
   of the backend scope, with no new subcategory introduced.

#### Scenario: Auto-invoke fires

- **WHEN** a user asks to write a test, set up `TestingModule`, fake `HandlerMeta`, mock
  `EventEmitter2`, or use `supertest` for a catalyst backend endpoint
- **THEN** Claude Code loads `catalyst-backend-testing/SKILL.md` before producing code

#### Scenario: Registry in sync

- **WHEN** `.claude/skills/REGISTRY.md` is opened
- **THEN** an entry for `catalyst-backend-testing` exists under the **Application Layer**
  subcategory of the backend scope alongside `catalyst-handler-composer`, `catalyst-field-schema`,
  and `catalyst-nestjs-primitives`
- **AND** no new subcategory was introduced

