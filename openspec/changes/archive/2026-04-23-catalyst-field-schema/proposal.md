## Why

The catalyst backend has one skill teaching how to compose handlers (`catalyst-handler-composer`)
but no skill explaining the **declarative data-access layer** that those handlers lean on: the
`FieldSchema` type, the `@Sanitize` / `@Format` / `@ApplySchema` decorators, the `Obj.diff` helper,
and the `QueryStatement` / `Operator` / `include` trio. handler-composer v2.0 cross-references this
layer conditionally ("when the skill exists, otherwise read source"); those fallbacks leave Claude
Code without a canonical reference on patterns it uses on every handler. This change closes that
gap.

A second motivation surfaced during exploration: `formatRecord()` in `@aurorajs.dev/core-back` does
NOT recurse into relations loaded via `QueryStatement.include`. That means sensitive fields (like
`password`, whose type handler `format()` returns `undefined` to prevent leaks) pass through
unfiltered when loaded as included relations — an actual data-leak vector. The upstream fix is
tracked as SPEC-07 in `aurora-catalyst-cli/ROADMAP.md` (added as a P0 security item). This change
does NOT fix the runtime; it documents the gap honestly in the skill, prescribes a manual-format
workaround, and cross-references SPEC-07. The skill's job is to teach safe usage under the current
runtime behavior.

## What Changes

- Create a new skill `catalyst-field-schema` at `backend/.claude/skills/catalyst-field-schema/` with
  a routing `SKILL.md` plus two references: `field-schema-and-decorators.md` (FieldSchema interface,
  16 type handlers with per-type semantics, the three decorators with decision tree + `payloadIndex`
  option, `Obj.diff` helper) and `query-statement.md` (QueryStatement shape, the 40+ Operator enum
  values grouped logically, `include` patterns, documented security gap with workaround, SPEC-07
  cross-ref).
- Inherit the **Step 0 — CLI-First Gate** pattern from handler-composer v2.0: field-schema.ts files
  are CLI-generated from YAML's `aggregateProperties`; hand-editing them breaks on the next
  `catalyst load`. The gate routes every field-schema task through the YAML + regenerate path.
- Anchor code examples in real runtime: `iam/user` (the only field-schema with `type: 'password'`),
  `iam/account` (enum with enumOptions + array + jsonb), `iam/tag` (minimal id+name+timestamps),
  `library/book` (complete API surface, used for QueryStatement signatures in
  controllers/resolvers).
- Document the security gap: `formatRecord` only iterates top-level schema fields, so
  `account.user.password` leaks on `include`. Prescribe manual formatting of related records or
  avoidance of `include` for entities with sensitive fields until SPEC-07 lands.
- Update `catalyst-handler-composer` cross-references (same change, coupling): drop the "when
  catalyst-field-schema exists, otherwise..." fallbacks in `SKILL.md`, `create-handler.md`,
  `update-handler.md`, and `read-handler.md`. Refs become unconditional.
- Register the new skill in `backend/CLAUDE.md` auto-invoke table and in
  `.claude/skills/REGISTRY.md` under the existing **Application Layer** subcategory (no new
  subcategory — 2 entries don't warrant fragmentation).

## Capabilities

### New Capabilities

- `catalyst-field-schema`: the AI-facing skill that teaches how the declarative data-access layer
  works in catalyst backend — FieldSchema and type handlers, @Sanitize/@Format/@ApplySchema
  decorators (with decision tree and `payloadIndex`), `Obj.diff` helper, QueryStatement shape,
  Operator enum, `include` patterns, and the current security gap around relation formatting with
  its workaround.

### Modified Capabilities

<!-- No baseline capability spec is being modified via delta. handler-composer's spec baseline does not constrain cross-reference wording, so updating its internal cross-refs is a file edit captured in tasks.md, not a spec-delta change. -->

## Impact

- **Files created**:
  - `backend/.claude/skills/catalyst-field-schema/SKILL.md`
  - `backend/.claude/skills/catalyst-field-schema/references/field-schema-and-decorators.md`
  - `backend/.claude/skills/catalyst-field-schema/references/query-statement.md`
- **Files modified**:
  - `backend/.claude/skills/catalyst-handler-composer/SKILL.md` — conditional cross-ref becomes
    unconditional
  - `backend/.claude/skills/catalyst-handler-composer/references/create-handler.md` — drop fallback
    paragraph on FieldSchema
  - `backend/.claude/skills/catalyst-handler-composer/references/update-handler.md` — drop fallback
    paragraph on Obj.diff
  - `backend/.claude/skills/catalyst-handler-composer/references/read-handler.md` — update
    cross-reference paragraph about QueryStatement/Operator/include
  - `backend/CLAUDE.md` — add auto-invoke row + update Project Skills Index with
    catalyst-field-schema
  - `.claude/skills/REGISTRY.md` — regenerated via `catalyst-update-skill-registry`; new entry under
    Application Layer
- **Files NOT modified in this change** (scope boundary):
  - `aurora-catalyst-cli/ROADMAP.md` — SPEC-07 entry was already added outside this change's scope.
  - `@aurorajs.dev/core-back` — the security fix is SPEC-07, a separate future change.
- **Dependencies**: none blocking. handler-composer is already archived; its cross-ref updates are
  edits to already-existing files.
- **No runtime code changes**. Documentation + skill only.
