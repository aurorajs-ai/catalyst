## Why

The generated backend has a hand-maintained aggregation file
`src/@config/drizzle/aurora-drizzle-schema.ts` that spreads every bounded
context's `<bc>Schema` / `<bc>Relations` into `auroraDrizzleSchema` /
`auroraDrizzleRelations` (fed into `CoreModule.forRoot({ schema, relations })`).
The CLI scaffolds this file EMPTY and its JSDoc instructs developers to extend
it MANUALLY for each new BC. When someone forgets — as just happened with the
`common` BC in the consumer project — the BC's tables are never registered, so
`db.query.<table>` is `undefined` at runtime and repositories throw
`TypeError: Cannot read properties of undefined (reading 'findFirst')`, while
boot-time seeders fail silently. A step that is mandatory for a generated BC to
work at all should not depend on a human remembering it.

## What Changes

- `catalyst generate` auto-registers each bounded context into
  `@config/drizzle/aurora-drizzle-schema.ts` — adding the
  `import { <bc>Schema, <bc>Relations } from '@app/<bc>/<bc>.relations';` and
  the `...<bc>Schema` / `...<bc>Relations` spreads into the two top-level
  aggregation object literals — as a side effect of generating any module of
  that BC.
- Registration is **idempotent by BC name**: the hook fires once per module and
  once per pivot (with the pivot's own BC name), and running generate any number
  of times converges to a single spread pair per BC.
- Registration is **order-safe and non-destructive**: a new `...<bc>Relations`
  spread is inserted in the leading spread region of `auroraDrizzleRelations`
  (after the last existing spread, before the first hand-written named override
  property), never appended at the end where it would shadow the hand-merged
  cross-BC overrides. Hand-written content — the `crossBcRelations` const, the
  named override properties, existing imports — is preserved untouched.
- A **shape-guard** protects developer customization: if a target aggregation
  object literal has been reshaped into a non-canonical form the helper cannot
  safely anchor, it warns and skips rather than clobbering.
- A new reusable, position-aware **spread-upsert AST primitive** is extracted so
  spread insertion into an object literal is no longer inlined ad hoc.
- The empty-scaffold base case (`export const auroraDrizzleSchema = {}`) is a
  supported first-registration path.

## Capabilities

### New Capabilities
<!-- none: this extends existing backend generation behavior -->

### Modified Capabilities
- `backend-module-generator`: adds the requirement that generating a module
  registers its bounded context into the Drizzle schema/relations aggregation
  file, idempotently, order-safely, and non-destructively.

## Impact

- **CLI code (this repo):** a new `CodeWriter` method (suggested
  `registerBcInDrizzleAggregation(boundedContextName)`) wired into
  `CodeWriter.declareBackSchemaInBcRelations` (`code-writer.ts:312`), which is
  already invoked per module (`back.handler.ts:592`) and per pivot
  (`back.handler.ts:638`); plus a reusable position-aware spread-upsert AST
  primitive. New Mocha/Chai unit + integration tests. No `.eta` template change.
- **Generated backends:** every BC that is generated after this change gets its
  aggregation entry written automatically; the manual-extension step in the
  scaffold JSDoc becomes a fallback, not a requirement. No change to the runtime
  wiring of `CoreModule.forRoot`.
- **Not touched / out of scope:**
  - The separately broken `catalyst add back` Identity package (missing
    `templates/backend/packages/{iam,o-auth,...}` trees) — a pre-existing,
    unrelated bug tracked by its own ticket.
  - The consumer project's `aurora-drizzle-schema.spec.ts` — a project-specific
    artifact, not a CLI-emitted file.
  - Migrating `registerBcAggregatorInNavMain` onto the new spread-upsert
    primitive — a mechanical follow-up left for a later change to keep this diff
    focused on the bug it fixes.
