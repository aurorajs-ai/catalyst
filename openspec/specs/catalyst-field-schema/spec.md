# catalyst-field-schema Specification

## Purpose
TBD - created by archiving change catalyst-field-schema. Update Purpose after archive.
## Requirements
### Requirement: Skill exists with canonical metadata

A skill SHALL exist at `backend/.claude/skills/catalyst-field-schema/SKILL.md` with YAML frontmatter
including `name: catalyst-field-schema`, a `description` field listing the trigger phrases (wiring
`@Sanitize` / `@Format` / `@ApplySchema` on a handler, composing a `QueryStatement`, using
`Operator`, understanding a field type's validate/sanitize/format behavior, editing a
`*.field-schema.ts` file), and the standard `license: MIT` plus `metadata.author: aurora` fields
used by the other project skills.

#### Scenario: Skill frontmatter resolves

- **WHEN** the skill file is read by Claude Code's skill loader
- **THEN** the `name` field resolves to `catalyst-field-schema`
- **AND** the `description` field includes explicit trigger phrases ("FieldSchema", "@ApplySchema",
  "@Format", "@Sanitize", "QueryStatement", "Operator", "field-schema.ts")
- **AND** the frontmatter shape matches the one used by `catalyst-handler-composer` and
  `catalyst-data-layer`

### Requirement: SKILL.md opens with a Step 0 — CLI-First Gate inherited from handler-composer v2.0

The body of `SKILL.md` MUST begin with a "Step 0 — CLI-First Gate" section that appears BEFORE "When
to Use" and routes every task through one of three branches:

1. **Add or change a field** → edit the module's YAML `aggregateProperties` and run
   `catalyst load back module --name=<bc>/<module> --force` to (re)generate `*.field-schema.ts`. Do
   NOT hand-edit the `.ts` file.
2. **Change a type's fundamental behavior** (e.g., password bcrypt rounds) → this is an upstream
   change to `@aurorajs.dev/core-back`; out of scope for this skill.
3. **Hand-edit `*.field-schema.ts` directly** → STOP; next `catalyst load` will produce a `.origin`
   conflict.

The gate MUST direct the reader to the `catalyst-handler-composer/references/cli-first-workflow.md`
reference for full `catalyst load` command documentation.

#### Scenario: AI asked to add a new field to a module

- **WHEN** the AI is asked to add a new field to a module's entity
- **THEN** Step 0 of `SKILL.md` routes the AI to edit the YAML's `aggregateProperties` and run
  `catalyst load`
- **AND** Step 0 prescribes NOT hand-editing the `*.field-schema.ts` file

#### Scenario: AI considers hand-editing a field-schema file

- **WHEN** the AI is about to edit a `*.field-schema.ts` file directly
- **THEN** Step 0 stops the action and prescribes the YAML + regenerate path
- **AND** the gate explains the lockfile / `.origin` conflict that hand-editing produces

### Requirement: Two reference files describe the declarative layer with anchored examples

Two companion files SHALL exist at `backend/.claude/skills/catalyst-field-schema/references/`:

- `field-schema-and-decorators.md` — the `FieldSchema` interface, the 16 type handlers with per-type
  semantics, the three decorators (`@Sanitize`, `@Format`, `@ApplySchema`) with decision tree and
  `payloadIndex` option, and the `Obj.diffAtomic` / `Obj.diff` pair. Anchored in real on-disk code: `iam/user` for
  `type: 'password'` + mixed types, `iam/account` for `type: 'enum'` with `enumOptions` +
  `type: 'array'` + `type: 'jsonb'`, `iam/tag` for the minimal example.
- `query-statement.md` — the `QueryStatement` class shape (`where`, `include`, `order`, `limit`,
  `offset`, `attributes`, `group`, `lock`), the `Operator` enum catalog grouped logically
  (comparison, inclusion, text, ranges, logical, PG-specific, array), `include` patterns for
  relations, the documented security gap with workaround, and a cross-reference to SPEC-07 in the
  CLI ROADMAP. Anchored in `library/book` controllers/resolvers for `QueryStatement` parameter
  signatures; `Operator` examples are synthesized and labeled as such.

#### Scenario: AI wires @ApplySchema on an update handler

- **WHEN** the AI reads `references/field-schema-and-decorators.md` to wire `@ApplySchema` on a
  handler
- **THEN** the reference shows the decision tree that routes the task to `@ApplySchema` (not
  `@Sanitize` alone and not `@Format` alone)
- **AND** the reference explains that `@ApplySchema` composes sanitize + format
- **AND** the reference describes the `payloadIndex` option for when the payload is not the first
  argument

#### Scenario: AI consults the password type handler behavior

- **WHEN** the AI reads `references/field-schema-and-decorators.md` to understand `type: 'password'`
  behavior
- **THEN** the reference describes the three phases (validate = string + minLength, sanitize =
  bcrypt.hashSync with 10 salt rounds, format = undefined)
- **AND** the reference anchors the example on `iam/user`'s `password` field

#### Scenario: AI composes a QueryStatement with a custom filter

- **WHEN** the AI reads `references/query-statement.md` to compose a `where` clause with `iLike`
  semantics
- **THEN** the reference prescribes `Operator.iLike` (imported from `@aurorajs.dev/core-back`),
  not the string literal `'[iLike]'`
- **AND** the reference explains the typo/drift risk of string literals

### Requirement: Security gap around include + formatRecord is documented with workaround

`references/query-statement.md` MUST contain a section explicitly describing the `formatRecord()`
non-recursion behavior, demonstrating a concrete leak (e.g., `account.user.password` leaking via
`include`), and prescribing the current workaround. The section MUST cross-reference SPEC-07 in
`packages/cli/ROADMAP.md` as the pending upstream fix.

The workaround MUST include at least one of:

- Manually format related records via a direct `formatRecord()` call before returning them from the
  handler.
- Avoid `include` for entities whose field-schema masks fields (e.g., IamUser with `password`).

#### Scenario: AI about to write a handler that includes an entity with sensitive fields

- **WHEN** the AI is composing a handler that loads a related entity via `include` and that entity's
  field-schema masks fields (e.g., loading IamUser as a relation)
- **THEN** `references/query-statement.md` explains that `formatRecord` does NOT recurse into
  included relations
- **AND** the workaround section prescribes the manual-format-before-return pattern OR skipping the
  include

### Requirement: Anti-patterns section names the six catalyst-field-schema smells

`SKILL.md` MUST contain an Anti-patterns section enumerating the following smells with catalyst
alternatives:

1. Hand-editing `*.field-schema.ts` → edit YAML + `catalyst load`.
2. String literal operators (`'[iLike]'`, `'[eq]'`, …) → use `Operator.iLike`, `Operator.eq`, … from
   `@aurorajs.dev/core-back`.
3. Assuming included relations get field-schema-formatted → they don't; see
   `references/query-statement.md` workaround + SPEC-07.
4. Duplicating `FieldSchema` validation inside the handler (re-checking `maxLength`, `nullable`,
   etc.) → `@ApplySchema` already did it.
5. Constructing Value Objects in the handler to validate → catalyst has no VOs; use `FieldSchema`
   `rules`.
6. Calling `formatRecord` / `sanitizeRecord` directly → always invoke via the decorator so timezone
   and meta pass through correctly.

#### Scenario: AI about to use a string literal operator

- **WHEN** the AI is about to write `where: { email: { '[iLike]': '%foo%' } }`
- **THEN** the Anti-patterns section of `SKILL.md` names the smell and prescribes `Operator.iLike`
- **AND** the AI imports `Operator` from `@aurorajs.dev/core-back` and uses `Operator.iLike` as
  the key

#### Scenario: AI considers duplicating FieldSchema validation inside main()

- **WHEN** the AI considers adding a `if (payload.name.length > 128) throw ...` check inside a
  handler whose `FieldSchema` already declares `maxLength: 128`
- **THEN** the Anti-patterns section explains that `@ApplySchema` already enforces `maxLength`
- **AND** the handler keeps only business validation that the FieldSchema cannot express

### Requirement: handler-composer cross-references become unconditional

The `catalyst-handler-composer` skill MUST reference `catalyst-field-schema` unconditionally
wherever it touches the declarative data-access layer; its prior "when catalyst-field-schema exists,
otherwise read source" conditional-fallback paragraphs in `SKILL.md`, `create-handler.md`,
`update-handler.md`, and `read-handler.md` MUST be removed.

#### Scenario: handler-composer refers to field-schema concepts

- **WHEN** `handler-composer/SKILL.md` or any of its references needs to reference `FieldSchema`,
  `@ApplySchema`, `@Format`, `Obj.diffAtomic`/`Obj.diff`, or `QueryStatement` semantics
- **THEN** the reference is unconditional (no "when it exists, otherwise..." fallback)
- **AND** the link points to the correct file within `backend/.claude/skills/catalyst-field-schema/`

### Requirement: Skill is registered in discovery artifacts under Application Layer

The skill MUST be registered in two places:

1. `backend/CLAUDE.md` — a new row in the "Skills (Auto-invoke based on context)" table with a
   trigger phrase (e.g., "Wiring `@ApplySchema` / `@Format` / `@Sanitize`; composing a
   `QueryStatement`; using `Operator`; understanding a field type's semantics") and the file path.
   The Project Skills Index one-liner at the bottom MUST list the new skill with all three files
   (SKILL.md + the two references).
2. `.claude/skills/REGISTRY.md` — regenerated via the `catalyst-update-skill-registry` skill. The
   new entry MUST sit under the existing **Application Layer** subcategory in the backend scope (no
   new subcategory).

#### Scenario: Auto-invoke fires

- **WHEN** a user asks to wire `@ApplySchema`, write a `QueryStatement`, or understand a field
  type's behavior
- **THEN** Claude Code loads `catalyst-field-schema/SKILL.md` before producing code

#### Scenario: Registry in sync

- **WHEN** `.claude/skills/REGISTRY.md` is opened
- **THEN** an entry for `catalyst-field-schema` exists under the **Application Layer** subcategory
  of the backend scope with the correct trigger phrase and path
- **AND** no new subcategory was introduced — the entry joins `catalyst-handler-composer` under
  Application Layer

### Requirement: query-statement.md states that the constraint argument is caller-supplied by default

The `queryStatement` vs `constraint` section of `references/query-statement.md` MUST state that BOTH
arguments arrive from the request on a generated endpoint — the generated resolver exposes the
constraint as `@Args('constraint')` and the generated controller takes it from the body — and MUST NOT
describe the constraint as "server-side scope … forwarded unchanged" without that qualification. The
current wording asserts a security property the code does not provide, and a reader who trusts it will
treat a caller-controlled input as trusted.

The section MUST then state what DOES make the constraint a server-side scope: a decorator on the
operation replaces that argument with a server-composed statement before the method body runs.
`@TenantConstraint()` is that mechanism for tenant scoping; the section MUST point to the
`tenant-scope-decorators` capability for its contract rather than restating it.

The section MUST keep, and MUST NOT weaken, the existing statement that the merge combines a non-empty
`where` on both sides under a conjunction and never wholesale-replaces one with the other — that is the
property the tenant predicate depends on.

The file exists in two byte-identical copies: the skill's own at
`backend/.claude/skills/catalyst-field-schema/references/query-statement.md` and the scaffold template at
`packages/cli/src/templates/backend/application/.claude/skills/catalyst-field-schema/references/query-statement.md`.
Both MUST be updated together; a generated project that inherits the stale copy inherits the false claim.

#### Scenario: AI reads the section to decide whether it can trust the constraint

- **WHEN** the AI reads the `queryStatement` vs `constraint` section
- **THEN** it learns that the constraint is caller-supplied on a generated endpoint
- **AND** it learns that a decorator replacing the argument is what turns it into a server-side scope

#### Scenario: The section names the tenant mechanism without restating it

- **WHEN** the section is read for how tenant isolation is applied
- **THEN** it names `@TenantConstraint()` and points to the `tenant-scope-decorators` capability
- **AND** it does not duplicate that capability's scenarios

#### Scenario: Both copies carry the same text

- **WHEN** the skill copy and the scaffold template copy are compared
- **THEN** they are identical

### Requirement: The skill documents the decimal contract

`backend/.claude/skills/catalyst-field-schema/SKILL.md` SHALL state the `decimal` contract where a
developer reasoning about a `*.field-schema.ts` entry finds it: a `decimal` field is a JavaScript
`number` on read and on write; the read converts the Postgres numeric string to a `number` and fails
loudly on a non-numeric value; the write accepts only a `number` within the declared
`decimals: [precision, scale]`; and a precision above 15 is rejected by the CLI because a JavaScript
number round-trips at most 15 significant digits exactly. The text SHALL describe the present
contract only, with no before/after narrative.

#### Scenario: A developer learns what a decimal field carries

- **WHEN** a developer reads the skill to understand what `type: 'decimal'` does at runtime
- **THEN** the skill states that the field is a `number` on read and on write
- **AND** it states the 15-significant-digit bound, the reason for it, and that the CLI rejects a
  precision above 15
