## Context

See `proposal.md` — Why for the measurement this change rests on and why `toWireDate` is dead code
while `toWireDateTime` is load-bearing.

Three constraints shape the approach, and none of them is obvious from the diff:

1. **The same content lives in four places.** The helper exists in the live app
   (`frontend/src/@aurora/lib/to-wire-date.ts`) and in the CLI scaffold mirror
   (`packages/cli/src/templates/frontend/application/src/@aurora/lib/to-wire-date.ts`). The call
   site exists in two `.eta` templates (`__module_name__-form.component.ts.eta` and its `-embed`
   twin) and in 9 already-generated components. Changing one and not the others is how the mirror
   drifts.
2. **The mirror is packager output with a CI gate, the `.eta` templates are hand-written source.**
   `.github/workflows/cli-template-drift-check.yml` regenerates
   `packages/cli/src/templates/{backend,frontend,monorepo}` with `node scripts/packager/publish.mjs`
   and fails the PR on any difference. The same workflow deliberately excludes
   `packages/cli/src/templates/codegen/` — the `.eta` tree is the CLI's own source, edited by hand.
   The two `packages/cli/src/templates/…` paths in this change are therefore governed by opposite
   rules.
3. **`packages/cli` is not a pnpm workspace member.** `pnpm --filter` does not reach it; the
   commands are `pnpm cli:test` / `pnpm cli:build`, or `pnpm --dir packages/cli <script>`.

`packages/cli/test/codegen/frontend/date-wire-normalization.test.ts` already exists and asserts
today's behaviour (`startDate: toWireDate(init?.startDate)` and both imports present). It is the
natural red-first anchor: inverting its assertions fails before the templates change.

## Goals / Non-Goals

**Goals:**

- One wire normaliser in the framework instead of two, with the surviving one carrying a comment
  that states the measured reason it exists.
- Template output and live generated code that agree, proven by a regeneration, not asserted.
- The scaffold mirror regenerated through the packager so the drift gate stays green.

**Non-Goals:**

- Changing what `toWireDateTime` does. Its body is untouched; only its JSDoc changes.
- Touching `formatIsoDate`, `formatUtcDate`, `formatIsoDatetime` or `utcDatePrefix`. `utcDatePrefix`
  loses one of its four call sites and stays exported — the other three (`date-picker.component.ts`,
  `format-utc-date.ts`, `format-iso-date.ts`) are live.
- Any backend change. Turning `GraphQLISODateTime` into a real scalar is the alternative that would
  make `toWireDateTime` unnecessary too; it is out of scope (see D4).
- Adding an automated parity check between `frontend/src/@aurora/lib/` and the scaffold twin. None
  exists today beyond the packager's own drift gate, and inventing one here would be a new
  architectural artifact.

## Decisions

### D1 — The live components are aligned BY HAND, not by regenerating their modules

**Chosen:** hand-edit the 18 call sites and 9 import sites across the 9 affected form components.

**Why.** The intended edit is mechanical and identical everywhere: unwrap one call
(`toWireDate(init?.x)` → `init?.x ?? null`) and drop one import specifier. A regeneration in this
repository does not deliver only that. Measured precedents: a `--force` regen of a single module
produced an `.origin` conflict file per touched file whose resolution was to restore and re-apply
the intended hunk by hand; and a regen silently rewrites three bounded-context-scope files
(`<bc>.navigation.ts`, `<bc>-icons.providers.ts`, `<bc>.seed.ts`) from a partial view, with no
`.origin` and no warning — it has previously revived a deliberately deleted sidebar entry, dropped
an icon used by another module, and duplicated a permission block hard enough to kill the backend at
boot. Hand-editing produces exactly what the new template emits and drags in none of that.

**Alternative rejected:** `catalyst generate front module --force` per affected module, then
reconcile every `.origin`. It costs nine reconciliation passes to obtain a one-line change per call
site, and every pass is an opportunity to adopt unrelated template drift.

**HR-CODEGEN-001** governs this decision and is honoured: the rule states explicitly that a file
carrying the `@aurora-catalyst-generated` header is hand-editable and that `.origin` reconciles on
the next regen (case 1 of its matrix). This change is not the "shadow module" the rule forbids —
the template is corrected in the same change, so hand edit and next regen converge.

### D2 — The hand edit is closed by a check that includes the consumer's Prettier

D1 is only safe if the hand-written result is byte-identical to what the generator WRITES — and the
generator does not write the raw render. `packages/cli/src/generator/engine/file-writer.ts` formats
every rendered file with the consumer project's Prettier before writing and hashing it. A check that
stops at the rendered string therefore compares against something that never reaches disk: an import
block wider than `printWidth` (100, the monorepo-root `.prettierrc`) can match the render and still differ
from the emitted file, which is enough to make the next `catalyst generate` produce an `.origin`.

Two routes close the gap; either is sufficient.

1. **A real regeneration** of one concrete module: **`business-partner-portal/supplier-document`**.
   It is the right probe because it is the only affected module carrying BOTH a `date` and a
   `dateTime` property, so a single regeneration exercises both branches of the changed dispatch.
   Regenerate with `--force` after the hand edit; because the file was edited, the generator writes
   its proposal beside it as an `.origin` pair instead of overwriting, and that `.origin` IS the
   comparison copy. The `.origin` is then rejected and the bounded-context-scope files the regen
   rewrote without asking are restored, leaving the tree exactly as the hand edit left it.
2. **Render plus format**: render the template as the CLI tests do (`render(TEMPLATE_FORM, …)`) and
   run the consumer's Prettier over the rendered string before diffing. Cheaper and with no
   working-tree side effects, but it exercises the template and the formatter rather than the whole
   emission pipeline — it would not catch a discrepancy introduced between the template and the
   emission pipeline.

The standing guard for the formatting half is `pnpm exec prettier --check`, run from `frontend/`
over the hand-edited components: a component that fails it cannot match generator output.

### D3 — The `DATE` branch is deleted, not rewritten

In both `.eta` templates the `date` case becomes indistinguishable from the generic case: the
generic branch already emits `<field>: init?.<field> ?? <default>`, and
`getPickModelDefault()` returns `'null'` for `date`. So the `else if (… === it.propertyType.DATE)`
branch is removed entirely and `date` falls through to the generic branch, which emits exactly
`<field>: init?.<field> ?? null`.

Keeping an explicit `date` branch that emits the same line would be indirection with no
declarative gain. The `dateTime` branch stays, because it genuinely differs.

**Behavioural delta to be aware of:** `toWireDate('')` returned `null` while `'' ?? null` yields
`''`. The empty string is not a value the contract can produce for a `date` column (the driver
returns `null` for a nullable column and a `YYYY-MM-DD` otherwise), so the delta is unreachable
through the API. It is recorded here so a reviewer does not read it as an oversight.

### D4 — The comment on `toWireDateTime` cites the mechanism, not a hypothesis

The current comment justifies both helpers as "a guard against non-conforming third-party data".
That claim was searched for and not found: no entry path in `frontend/src/app/**` reaches a form
model bypassing the Aurora backend contract. It is replaced — in the helper's JSDoc and in the
matching comment block of both `.eta` templates — by the measured mechanism: `GraphQLISODateTime`
is declared in SDL with no implementation, so graphql-js serialises it with `identityFunc` and the
Postgres driver's raw text (`2026-08-30 22:00:00+00`) reaches the browser unchanged, and the helper
converts it to UTC ISO for the form model. Short and factual, per the project's comment rule: a WHY and a
non-obvious constraint, not a narration.

The sentence about `date` needing no normalisation is worth one line in the same comment, so the
next reader does not restore the wrapper "for symmetry".

### D5 — The scaffold twin is regenerated, never hand-edited

`packages/cli/src/templates/frontend/application/src/@aurora/lib/to-wire-date.ts` and its `.spec.ts`
are packager output. They are produced by `node scripts/packager/publish.mjs` — the same command CI
runs — and committed. Hand-editing them to the same content would pass CI today and normalise a
habit that eventually will not.

**HR-ARTIFACTS-001** is honoured by this: the mirror stays in the "tracked WITH a drift gate" state
the rule allows, and the gate keeps being the proof that source and mirror match.

Because `publish.mjs` republishes everything, the run's diff must be inspected before committing:
anything outside `…/frontend/application/src/@aurora/lib/to-wire-date.*` is pre-existing mirror
drift, and belongs in its own commit with its own justification, never smuggled in as a rider.

### D6 — Test strategy and runners

TDD is active. Two suites carry this change, each with its own runner:

| Subject | Runner | Scoped command |
| --- | --- | --- |
| Generator templates | mocha, via `pnpm cli:test` | `cd packages/cli && OCLIF_TEST_ROOT="$(pwd)" pnpm exec mocha --forbid-only "test/codegen/frontend/date-wire-normalization.test.ts"` |
| `@aurora` lib helper | vitest, via `pnpm front:test` | `pnpm --filter aurora-front exec ng test --include "src/@aurora/lib/to-wire-date.spec.ts"` |

`pnpm --filter` does NOT reach `packages/cli`; it prints "No projects matched the filters" and exits
0 having run nothing. The full suites (`pnpm cli:test`, `pnpm front:test`) run once at the end; the
scoped commands above are what the red → green loop uses.

The red step is real in both suites: `date-wire-normalization.test.ts` currently asserts
`startDate: toWireDate(init?.startDate)` and the presence of the `toWireDate` import, so inverting
those assertions fails against today's templates. In the frontend suite, removing the `toWireDate`
`describe` block is a deletion rather than a new failing test — the compiler is what turns red there
(the spec stops resolving the import), which is the correct signal for a removal.

Compilation is a gate in its own right for the 9 hand-edited components: `pnpm front:build` is what
proves no import specifier was left dangling.

## Risks / Trade-offs

- **A hand edit silently diverges from the template** → D2's regeneration check on
  `business-partner-portal/supplier-document`, plus the CLI test asserting the emitted line exactly.
- **The verification regen leaves debris** (`.origin` files, rewritten `<bc>.navigation.ts` /
  `<bc>-icons.providers.ts`) → the check ends with an explicit rejection and restore step, and a
  `git status` that must show only the intended edits before the PR.
- **The mirror regeneration pulls in unrelated drift** → inspect
  `git status --porcelain -- packages/cli/src/templates/{backend,frontend,monorepo}` after
  `publish.mjs`; anything beyond the two `to-wire-date.*` files is pre-existing drift and is handled
  separately (D5).
- **A downstream scaffolded application imports `toWireDate`** → this is the BREAKING item in the
  proposal. There is no migration shim by design: the correct replacement is to seed the field
  directly, and a deprecated alias would preserve exactly the misunderstanding this change removes.
- **`BR-BILLER-001`'s `### Implementa` pointer goes stale** → the pointer is refreshed in this
  change. The rule's semantics are untouched, so no derogation is involved; per
  `business-rules-guard`, correcting a citation is a maintenance edit, not a semantic one.
