## Context

The generated backend feeds a single Drizzle engine one merged schema and one
merged relations config via `CoreModule.forRoot({ schema, relations })`. That
merge lives in a hand-maintained file, `src/@config/drizzle/aurora-drizzle-schema.ts`,
which spreads each bounded context's `<bc>Schema` / `<bc>Relations` into two
top-level object literals:

```ts
export const auroraDrizzleSchema = { ...iamSchema, ...oAuthSchema, /* … */ };

export const auroraDrizzleRelations = {
  ...iamRelations,
  ...oAuthRelations,
  // hand-written cross-BC overrides follow the spreads:
  hubApp:     { /* deep-merged cross-BC relations */ },
  iamAccount: { /* … */ },
};
```

The CLI scaffolds this file with EMPTY objects (`export const auroraDrizzleSchema = {}`)
and its JSDoc tells developers to extend it by hand for every new BC. That
manual step is easy to forget: when a BC is not registered, `db.query.<table>`
is `undefined` at runtime and repositories throw
`TypeError: Cannot read properties of undefined (reading 'findFirst')`, and
boot-time seeders fail silently. This exact bug just hit the `common` BC.

The CLI already assembles the per-BC `<bc>.relations.ts` file automatically via
`CodeWriter.declareBackSchemaInBcRelations` (`code-writer.ts:312-348`), invoked
per module (`back.handler.ts:592`, `addReferences`) and per pivot
(`back.handler.ts:638`, `addPivotReferences`). The aggregation file that
consumes those per-BC exports is the one gap still left to humans. This change
closes it with the same idempotent, AST-driven approach already proven for the
frontend sidebar-icon aggregator (`registerBcAggregatorInNavMain`,
`code-writer.ts:981-1072`).

## Goals / Non-Goals

**Goals:**

- Auto-register each BC into `aurora-drizzle-schema.ts` as a side effect of
  generating any of its modules — no manual editing required for a generated BC
  to boot.
- Idempotent by BC name across multiple modules, pivots, and repeated generate
  runs.
- Order-safe and non-destructive: preserve the hand-written override properties,
  the `crossBcRelations` const, and all existing imports.
- Extract a reusable, position-aware spread-upsert AST primitive so spread
  insertion is no longer inlined ad hoc.

**Non-Goals:**

- Fixing the separately broken `catalyst add back` Identity package (missing
  `templates/backend/packages/{iam,o-auth,...}` trees) — pre-existing unrelated
  bug, its own ticket.
- Touching the consumer project's `aurora-drizzle-schema.spec.ts` — a
  project-specific artifact, not a CLI-emitted file.
- Migrating `registerBcAggregatorInNavMain` onto the new primitive — a
  mechanical follow-up deferred to keep this diff focused (see D4).
- Special-casing per BC category (`common` / `tools` / iam). There is no
  separate installer path for `.relations.ts`; every BC flows through the same
  per-module hook, so no category branching is needed.

## Decisions

### D1 — Hookpoint: piggyback on `declareBackSchemaInBcRelations`

The new registration is invoked from inside
`CodeWriter.declareBackSchemaInBcRelations` (`code-writer.ts:312-348`). That
method is the single existing place that already runs once per module
(`back.handler.ts:592`) and once per pivot (`back.handler.ts:638`), and for a
pivot the `CodeWriter` is constructed with the PIVOT's own BC name
(`boundedContextName: pivot.boundedContextName.toLowerCase()`,
`back.handler.ts` pivot loop). So calling `registerBcInDrizzleAggregation(this.boundedContextName)`
from there gives correct BC attribution for both modules and pivots for free,
and the idempotency guard (D2/D3) absorbs the fact that the hook fires many
times per BC.

- **Alternative considered — a new dedicated hook wired separately in
  `back.handler.ts`:** rejected. It would duplicate the per-module + per-pivot
  call sites the existing method already owns and risk drift between the two
  registrations (per-BC relations vs. aggregation) that must always move
  together.
- **Alternative considered — one of the orphaned `installers/*.ts`:** rejected.
  Those are largely orphaned and not on the generate path; `common`/`tools`/iam
  all flow through the same per-module path, so there is no installer seam to
  hook.

### D2 — What to register: import + two spreads, keyed by BC name

For BC `<bc>` (camelCase `<bcCamel>`, kebab `<bcKebab>`), registration adds:

- an import `import { <bcCamel>Schema, <bcCamel>Relations } from '@app/<bcKebab>/<bcKebab>.relations';`
  (matching the aggregation's existing import style), added only if absent;
- `...<bcCamel>Schema` into `auroraDrizzleSchema`;
- `...<bcCamel>Relations` into `auroraDrizzleRelations`.

Idempotency is decided by the spread-expression text (`...<bcCamel>Schema` /
`...<bcCamel>Relations`) and by the import specifier — never by blind append.
This mirrors `registerBcAggregatorInNavMain`, which is idempotent by
spread-expression text and import presence.

### D3 — Order gotcha and anchor safety

`auroraDrizzleRelations` mixes leading `...<bc>Relations` SPREADS followed by
hand-written named OVERRIDE properties (`hubApp: {...}`, `iamAccount: {...}`)
that deep-merge cross-BC relations. Object spread is last-wins, so a new
`...<bc>Relations` spread appended AFTER the overrides would shadow those
hand-merged bodies. Therefore a new relations spread MUST be inserted in the
SPREAD region — after the last existing `SpreadAssignment`, before the first
named property. `auroraDrizzleSchema` is all-spreads with no overrides, so
appending there is equivalent to spread-region insertion; the primitive handles
both uniformly.

Anchor safety follows the `registerBcAggregatorInNavMain` structural pattern:

1. **Structural anchor** — locate specifically the top-level exported
   `auroraDrizzleSchema` / `auroraDrizzleRelations` variable declarations whose
   initializer is an inline object literal. Never resolve by comment/marker.
2. **Shape-guard** — if a target initializer is not an inline object literal the
   helper can anchor (reshaped by the developer — e.g. a function call or a
   spread of an imported constant), emit a skip warning naming the file and do
   not mutate. A missing file is a silent no-op (no throw), like
   `registerBcAggregatorInNavMain`'s `if (!fs.existsSync(...)) return`.
3. **Idempotency guard** — return early if the spread already exists (D2).
4. **Import idempotency** — add the import only if absent.
5. Mutate only the import + the two spreads, then `saveAndTrack(sourceFile)` so
   the file goes through the end-of-run Prettier pass.

The helper MUST NOT touch the `crossBcRelations` const or any override property.

**Known limitation (safe-by-default):** an aggregation whose export uses
`export const auroraDrizzleSchema = { ... } satisfies X` — a `SatisfiesExpression`
initializer rather than a bare inline `ObjectLiteralExpression` — is not
anchorable by the structural guard, so auto-registration warns and falls back
to the manual-extension step (the shape-guard sees the `satisfies` wrapper, not
the object literal). This is a conscious safe-by-default trade-off: skip rather
than risk clobbering a developer-reshaped export. If this shape becomes common,
unwrapping a `SatisfiesExpression` to reach its inner object literal is a small
follow-up.

### D4 — Extract a reusable position-aware spread-upsert primitive

The existing AST driver `ObjectDriver.upsertProperty`
(`drivers/object.driver.ts:23-34`) only handles named `PropertyAssignment`; no
driver inserts a SPREAD element. The only spread-insertion precedent is inlined
inside `registerBcAggregatorInNavMain`. This change extracts a reusable,
position-aware primitive — e.g. `ObjectDriver.upsertSpread(objLiteral, expressionText, { position: 'spread-region' })`
(or an equivalent small dedicated helper) — that:

- is idempotent (no-op when `expressionText` already exists as a spread);
- when `position: 'spread-region'`, inserts after the last existing
  `SpreadAssignment` and before the first named property (falling back to
  append when there are no named properties — covers the all-spreads
  `auroraDrizzleSchema` and the empty-object base case);
- returns whether it mutated, so the caller can gate the import add / save.

The new `CodeWriter.registerBcInDrizzleAggregation(boundedContextName)` consumes
this primitive for both object literals.

- **Decision (user):** extract the primitive now; do NOT refactor
  `registerBcAggregatorInNavMain` onto it in this change — that migration is a
  future follow-up, tracked but out of scope, to keep this diff focused on the
  bug fix.
- **Alternative considered — inline the spread logic again in the new method:**
  rejected per the user's D4 decision; a second inlined copy is exactly the
  duplication the extraction removes.

### D5 — Base case: empty scaffold

`export const auroraDrizzleSchema = {}` / `= {}` must work: the primitive's
spread-region insertion falls back to appending into an otherwise empty object
(no existing spreads, no named properties). No scaffold-template change is
required; the empty scaffold stays the shipped starting point.

## Testing strategy

This repo uses Mocha + Chai. Two layers, mirroring existing tests:

- **Pure AST-util unit test** (in-memory `ts-morph` `Project`, mirroring
  `test/generator/utils/relations-file.test.ts`): exercises the spread-upsert
  primitive directly — idempotency (run twice → identical output), inserts the
  spread in the spread region NOT after overrides, preserves a fixture
  `crossBcRelations` block + override properties untouched, and the
  empty-scaffold base case.
- **CodeWriter integration test** (tmp-dir, real file, mirroring
  `test/generator/engine/code-writer/code-writer-icons.test.ts` and
  `code-writer-drizzle-anchor.test.ts`): first-registration writes import +
  both spreads; no-op on second registration of the same BC; multi-BC ordering;
  skip-with-warning on a non-canonical shape; no-op (no throw) when the target
  file is missing.

Per the TDD discipline for this change: the failing tests are written first,
observed to fail, then the primitive and the `CodeWriter` method implement them
to green.

## Risks / Trade-offs

- **[A developer legitimately reshapes the aggregation and loses auto-registration]**
  → The shape-guard skips with a warning rather than clobbering; the developer
  keeps their shape and falls back to the manual step the scaffold JSDoc already
  documents. Safe-by-default: never destroy hand-written code.
- **[Import-style mismatch — the aggregation uses a different import convention
  than the helper emits]** → The helper matches the aggregation's existing
  import style (`@app/<bc>/<bc>.relations`) and adds the import only when absent;
  the integration test asserts the exact import specifier.
- **[Spread inserted in the wrong place shadows overrides]** → Directly targeted
  by D3 and its dedicated scenarios (spread-region insertion, overrides
  preserved); this is the highest-value assertion in the suite.
- **[Two registrations that must move together drift apart]** → Mitigated by D1:
  both the per-BC relations assembly and the aggregation registration hang off
  the same `declareBackSchemaInBcRelations` hook.

## Migration Plan

- Ship the CLI change; no consumer migration is required. Backends generated
  after this change self-register.
- Existing consumer backends with a hand-maintained aggregation are unaffected:
  the next `catalyst generate` for a BC converges to the same single spread pair
  it already has (idempotent), leaving overrides and `crossBcRelations` intact.
- Rollback: revert the CLI change; the scaffold JSDoc's manual-extension step
  remains the documented fallback.

## Open Questions

- None. The hookpoint, registration payload, order gotcha, primitive extraction,
  and testing approach are all grounded in existing code and the user's D4
  decision.
