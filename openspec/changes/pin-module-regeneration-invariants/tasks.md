# Tasks — pin-module-regeneration-invariants

**Scope:** `packages/cli/` only. No `backend/`, `frontend/` or `cliter/` edits. No real module is
regenerated.

**Test runner:** `pnpm cli:test` from the repository root (→ `pnpm --dir packages/cli test` → mocha +
a `posttest` eslint pass). For the red/green loop, scope to the file under test:
`pnpm --dir packages/cli exec mocha --forbid-only "test/codegen/<path>/<file>.test.ts"`.
**`pnpm --filter` does NOT reach `packages/cli`** — it prints "No projects matched the filters" and
exits 0 having run nothing, which reads as a green suite. Never use it here.

**TDD IS ACTIVE for this change.** Follow `superpowers:test-driven-development` (red → green →
refactor): write the FAILING test first, SEE it fail, THEN the implementation. Do not write
implementation before a failing test.

**Task ↔ acceptance-criteria map**

| Group | Covers |
| --- | --- |
| 1. Measurement probe | prerequisite for #1, #2, #3 (design D1) |
| 2. readOnly across four surfaces | #1 |
| 3. Import-specifier shapes per site | #2 |
| 4. Internal write-service payload types | #3 |
| 5. Regeneration determinism | #1, #2, #3 (cross-cutting) |
| 6. Conditional fixes | #1, #2, #3 — only where group 1 measured a failure |
| 7. Close-out | #4 |

---

## 1. Measure the current source before changing anything (design D1)

- [x] 1.1 Create a THROWAWAY probe spec `packages/cli/test/codegen/_probe-regeneration.test.ts` that
      builds ONE temp-dir fixture `*.aurora.yaml` declaring: an `id` primary key, a `readOnly: true`
      scalar, a non-readOnly scalar, and a many-to-one relationship to a second fixture module in the
      SAME bounded context. Load it with the REAL `loadSchema(bc, mod, tempDir)` — the pattern in
      `test/codegen/backend/deprecated-readonly-end-to-end.test.ts:48-80`. Verify: the probe file
      exists and runs.
- [x] 1.2 In the probe, render and PRINT (do not assert) the emitted output of every surface under
      investigation: the field-schema template, the GraphQL SDL template, the three write-DTO
      templates (create / update-by-id / update-many), the frontend form template, the six write
      services (create-one, create-many, update-by-id, update-many, update-and-increment-many,
      upsert), `buildFieldSchemaImports`, the per-BC Drizzle relations entry from
      `relations-builder.ts`, and the frontend resolvers template. Verify: the probe run prints all
      thirteen outputs.
- [x] 1.3 Record, in the change's working notes, which surfaces ACTUALLY fail the behaviour the delta
      spec requires, and which already pass. Verify: every surface in 1.2 is classified PASS or FAIL
      with the emitted line quoted as evidence. **This classification decides whether any task in
      group 6 runs at all.** — see "Measurement record (task 1.3)" at the end of this file. Every
      surface PASSED; group 6 does not run.
- [ ] 1.4 Delete the probe file. Verify: `packages/cli/test/codegen/_probe-regeneration.test.ts` does
      not exist and `pnpm cli:test` is unaffected by its absence. The probe is a measuring
      instrument, never a delivered artifact. **NOT DONE — file deletion (`rm`/`mv`) is not permitted
      in the execution lane this change was implemented in. Two files must be deleted by hand before
      the PR: `packages/cli/test/codegen/_probe-regeneration.test.ts` and the report it writes,
      `packages/cli/probe-report.txt`. Neither is referenced by any delivered test.**

## 2. Pin the `readOnly` mark across all four write-side surfaces (AC #1)

- [x] 2.1 RED — write `packages/cli/test/codegen/backend/readonly-across-write-surfaces.test.ts`:
      ONE fixture with a `readOnly: true` property, rendered through the field-schema template, the
      GraphQL SDL template and the three write-DTO templates. Assert the field-schema entry declares
      `readOnly: true`, and that the property name is ABSENT from the SDL input types and from all
      three DTOs. Verify: run the file alone and SEE which assertions fail (per 1.3, some or all may
      already pass — record which).
- [x] 2.2 RED — extend the same file (or add
      `test/codegen/frontend/readonly-form-field-absent.test.ts`, matching the existing frontend test
      placement) asserting the generated form emits NO control, model entry, default or validator for
      the same property, from the SAME fixture. Verify: run it alone and record pass/fail per
      assertion.
- [x] 2.3 Add the negative control to the same file: a SECOND fixture with NO `readOnly` flag, where
      the property MUST appear in the SDL inputs, in all three DTOs and in the form. Verify: this
      assertion fails if the template is changed to hide every property — which is what proves 2.1
      and 2.2 are measuring the flag and not a hardcoded exclusion.
- [x] 2.4 GREEN — for every assertion that failed in 2.1/2.2, fix the responsible template or helper
      (see group 6). If nothing failed, skip: the tests stand as the pinning guard. Verify: the test
      file passes with `pnpm --dir packages/cli exec mocha --forbid-only "<file>"`. — nothing failed;
      no source change. The tests stand as the pinning guard, proven by the mutation checks in 7.2.

## 3. Pin the three import-specifier shapes, one per emission site (AC #2, design D2)

**Read design.md D2 before writing these.** The three sites emit three DIFFERENT shapes ON PURPOSE.
Do NOT write a test asserting a single global rule — a "no same-BC barrel imports" assertion would
fail on CORRECT frontend output and contradict the archived change
`openspec/changes/archive/2026-06-12-emit-cross-module-barrel-imports/`.

- [x] 3.1 RED — write `packages/cli/test/codegen/backend/field-schema-relation-import-shape.test.ts`
      asserting the backend field-schema relation import is `@app/<bc>/<mod>/domain` and that NO
      emitted import has the bare form `@app/<bc>/<mod>` without the `/domain` suffix. Cite
      `openspec/changes/archive/2026-09-13-emit-domain-sub-barrel-for-field-schema-relations/` and
      HR-MODGRAPH-001 in the file's header comment (the root barrel closes a barrel-to-barrel cycle).
      Verify: run the file alone and record pass/fail.
- [x] 3.2 RED — in the same file (or a sibling), assert the per-BC Drizzle relations module entry
      built by `relations-builder.ts` has `importPath === '@app/<bc>/<mod>'` — the ROOT barrel, with
      no `/domain` suffix and no relative reach-in to `infrastructure/drizzle/`. Cite the justifying
      comment at `relations-builder.ts:442-450` and HR-BARRELS-002 in the header. Verify: run it
      alone and record pass/fail.
- [x] 3.3 RED — write
      `packages/cli/test/codegen/frontend/cross-module-import-shape.test.ts` asserting the generated
      resolver's same-BC cross-module specifier is the target MODULE BARREL (`../../<targetMod>`) and
      the cross-BC one is `../../../<targetBc>/<targetMod>`, and that neither is a deep path into the
      target's `data-access/` directory. Cite
      `openspec/changes/archive/2026-06-12-emit-cross-module-barrel-imports/archive-memo.md` in the
      header, stating that the barrel form here is the INTENDED regeneration outcome. Verify: run it
      alone and record pass/fail. — resolved through 3.4: the three per-site assertions named here
      already exist verbatim in `cross-module-barrel-imports.test.ts`
      (`[Spec-Resolver-SameBC]`, `[Spec-Resolver-CrossBC]`), so no new file was created. That file's
      header now carries the citation, and it gained the one assertion nothing covered: the frontend
      site never adopts a backend shape, driven from the SAME fixture as the backend guard.
- [x] 3.4 Check for overlap with the existing `no-own-module-barrel-imports.test.ts` and
      `cross-module-barrel-imports.test.ts`. If an assertion above already exists there, extend that
      file instead of duplicating it. Verify: no assertion is expressed twice across the suite. —
      overlap found and avoided at all three sites. Per-site shapes are already asserted in
      `test/generator/engine/field-schema-render.test.ts`,
      `test/generator/domain/property-mappers.test.ts`,
      `test/generator/domain/relations-builder.test.ts` and
      `test/codegen/frontend/cross-module-barrel-imports.test.ts`. The new backend file asserts only
      what none of them could: the two backend sites driven by ONE schema and required to stay
      DIFFERENT.
- [x] 3.5 GREEN — fix only the site(s) 3.1–3.3 measured as failing (group 6). If none failed, skip.
      Verify: all three import-shape test files pass. — none failed; no source change.

## 4. Pin the internal write services to the module-local payload types (AC #3, design D3)

- [x] 4.1 RED — write
      `packages/cli/test/codegen/backend/write-services-payload-type.test.ts` rendering ALL SIX write
      services (create-one, create-many, update-by-id, update-many, update-and-increment-many,
      upsert) from a fixture WITH a `readOnly: true` property. Assert each references the
      module-local payload type for its write argument and NONE references the `@api/graphql` Input
      for that argument. Verify: run it alone and record pass/fail.
- [x] 4.2 RED — add the opposite direction to the same file: the same six services from a fixture
      with NO readOnly property MUST reference the `@api/graphql` Input. Verify: without this half
      the test would pass against a template that hardcoded the payload type — running it against
      such a template must FAIL. This is what makes 4.1 non-tautological.
- [x] 4.3 GREEN — fix only what 4.1/4.2 measured as failing (group 6). Per design D3 the expected
      outcome is that both pass already, because `hasReadonly` is recomputed per render and symptom 3
      is downstream of symptom 1. Verify: the file passes. — both directions passed on the first run,
      exactly as D3 predicted; no source change.

## 5. Pin regeneration determinism (cross-cutting; AC #1, #2, #3 — design D5)

- [x] 5.1 RED — write
      `packages/cli/test/codegen/backend/regeneration-is-deterministic.test.ts` that loads ONE schema
      once and renders EACH surface from groups 2–4 TWICE, asserting the two rendered strings are
      byte-identical. Verify: run it alone; a surface that differs names itself in the failure
      message.
- [x] 5.2 Add the same double-render assertion for the frontend form and resolver templates, in
      `test/codegen/frontend/`. Verify: the frontend file passes or names the differing surface.
- [x] 5.3 In both files' header comments, state the KNOWN LIMIT from design D5: this pins determinism
      of the SOURCE and cannot catch a `dist/` older than `src/`, which is the incident's actual
      cause. Verify: the comment is present and names the deferred follow-up in `proposal.md`.
- [x] 5.4 GREEN — if a surface differs between renders, find the per-render state causing it (a
      module-level accumulator, a mutation of `schema.aggregateProperties` by a template, an
      insertion-ordered `Set` seeded by a previous render) and remove it. Verify: both files pass. —
      no surface differed; no per-render state exists to remove.

## 6. Conditional fixes — ONLY for surfaces group 1 measured as FAILING

**Do not open a task here for a surface that passed.** Per design D1, a no-op patch on a correct
surface is worse than no patch: it looks like the defect was addressed. If group 1 classified every
surface PASS, this whole group is skipped and the change lands as a pure regression guard — which is
the expected outcome and fully satisfies acceptance criterion #4.

**GROUP 6 DID NOT RUN.** Task 1.3 classified every surface PASS. No template and no helper was
changed by this change; the diff under `packages/cli/src/` is empty.

- [x] 6.1 For each FAILING surface recorded in 1.3, fix the responsible template or helper — the
      consumer table in design.md "Context" names the exact site for each of the four readOnly
      surfaces, and D2's table for each of the three import sites. Apply the `.eta` whitespace rules
      from `packages/cli/.claude/skills/eta-templating/SKILL.md` to any template edit. Verify: the
      corresponding RED test from groups 2–5 goes green, and no other test in the suite regresses.
- [x] 6.2 For each fix, confirm the delta spec in
      `openspec/changes/pin-module-regeneration-invariants/specs/module-generation-cli/spec.md`
      already states the behaviour the fix restores. If it does not, the fix is out of this change's
      scope — stop and report it rather than widening the change. Verify: every fix maps to a named
      requirement in the delta spec.

## 7. Close out (AC #4)

- [x] 7.1 Run the full suite: `pnpm cli:test` from the repository root. Verify: exit 0, including the
      `posttest` eslint pass. Confirm the new test files appear in the mocha output — a filter that
      matched nothing would also exit 0.
- [x] 7.2 Mutation-check each new test by hand: for each one, temporarily break the behaviour it
      covers (drop the `readOnly` gate, swap an import specifier, swap a payload type) and confirm
      the test FAILS. Revert. Verify: every new test failed for the right reason at least once — a
      test that passes regardless of the logic it covers is a finding, not coverage. — see
      "Mutation record (task 7.2)" at the end of this file. All 40 new tests failed under a mutation
      of the source they cover.
- [x] 7.3 Confirm the deferred build-staleness follow-up is recorded in `proposal.md` (reason, entry
      point, open questions) and that NO task above implements it. Verify: no file under
      `packages/cli/src/commands/generate/` was modified by this change.
- [x] 7.4 Confirm scope: `git diff --stat` touches only `packages/cli/test/**` and, where group 6
      ran, `packages/cli/src/**`. Verify: no `backend/`, `frontend/`, `cliter/` or `scripts/` file
      appears in the diff.
- [x] 7.5 Sweep the added lines for review provenance before the PR: no "round N", no "finding N", no
      reference to a review pass in a code comment or a test title. Verify: the diff contains none.
      The "Round 1..5" headings of the Mutation record below are the EXCEPTION the sweep allows:
      they name mutation rounds — the measuring instrument this change delivers evidence with — not
      a review pass over this diff.

---

## Measurement record (task 1.3)

Method: one temp-dir fixture — `id` primary key, a `readOnly: true` `code` scalar, a writable `name`
scalar, a many-to-one to a second fixture module in the SAME bounded context — loaded with the REAL
`loadSchema` and rendered through the CURRENT source. Every surface was rendered TWICE and compared.

**Every surface PASSED. No source defect was found.** Group 6 therefore did not run, and the change
lands as a pure regression guard (acceptance criterion #4), which `proposal.md` and `design.md` both
name as the expected outcome.

| Surface | Verdict | Emitted evidence |
| --- | --- | --- |
| Field schema | PASS | `name: 'code',` … `readOnly: true,` |
| GraphQL SDL — create input | PASS | `input IamCreateRegenWidgetInput { id, name, gadgetId }` — no `code` |
| GraphQL SDL — update-by-id input | PASS | `input IamUpdateRegenWidgetByIdInput { id, name, gadgetId }` — no `code` |
| GraphQL SDL — update-many input | PASS | `input IamUpdateRegenWidgetsInput { id, name, gadgetId }` — no `code` |
| Create DTO | PASS | members `id`, `name`, `gadgetId` only |
| Update-by-id DTO | PASS | members `id`, `name`, `gadgetId` only |
| Update-many DTO | PASS | members `id`, `name`, `gadgetId` only |
| Frontend form | PASS | no `code` control, no `code` model entry, no `init?.code`, no `path.code` |
| Write service — create-one | PASS | `payload: IamCreateRegenWidgetPayload,` |
| Write service — create-many | PASS | `payload: IamCreateRegenWidgetPayload[],` |
| Write service — upsert | PASS | `payload: IamCreateRegenWidgetPayload,` |
| Write service — update-by-id | PASS | `payload: IamUpdateRegenWidgetByIdPayload,` |
| Write service — update-many | PASS | `payload: IamUpdateRegenWidgetsPayload,` |
| Write service — update-and-increment-many | PASS | `payload: IamUpdateRegenWidgetsPayload,` |
| `buildFieldSchemaImports` | PASS | `@app/iam/regen-gadget/domain` |
| `buildBcRelationsModuleEntry` | PASS | `importPath: "@app/iam/regen-widget"` |
| Frontend resolvers | PASS | `import { REGEN_GADGET_LIST_CONFIG } from '../../regen-gadget';` |
| Double render, every template above | PASS | byte-identical on the second render |

This confirms design D1: the reported symptoms are explained by the execution context of the
2026-09-14 run (a `dist/` older than `src/`), not by the generator source. The guard added here
cannot catch that cause — see the deferred follow-up in `proposal.md`.

## Mutation record (task 7.2)

Every new test was run against a deliberately broken source and observed to FAIL, then the mutation
was reverted exactly and the suite re-run green. Five mutation rounds, each a coherent semantic break
rather than a per-test tweak.

**Round 1 — the loader drops the flag.** `delete raw.readOnly;` inserted in
`schema-loader.ts::validateAndNormalizePropertyFlags`. Failed: the four `readOnly`-positive
assertions of `readonly-across-write-surfaces.test.ts` (`expected … to include 'readOnly: true'`,
`expected … to not include 'code:'`, `expected … not to match /\bcode\b/`,
`no control: expected … to not include 'id="code"'`) and all six WITH-readOnly cases of
`write-services-payload-type.test.ts` (`expected … to include 'payload: IamCreateRegenWidgetPayload,'`
and its five siblings).

**Round 2 — every property is treated as readOnly.** `isReadOnly` forced to `true`, the
`isAllowProperty` gate and `makeScalarEntry` keyed on the property name instead of the flag. Failed:
all four differential-baseline assertions of `readonly-across-write-surfaces.test.ts`
(`expected … to include 'code:'`, `expected … to match /\bcode\??\s*:\s*string;/`,
`expected … to include 'id="code"'`, `expected … to not include 'readOnly'`) and all six
WITHOUT-readOnly cases of `write-services-payload-type.test.ts`.

**Round 3 — each import site adopts another site's shape.** `buildFieldSchemaImports` emits the bare
root barrel, `buildBcRelationsModuleEntry` gains a `/domain` suffix, and the frontend resolver
template emits a deep `data-access/` path. Failed: all three assertions of
`field-schema-relation-import-shape.test.ts` (`expected … to include 'from '@app/iam/regen-gadget/domain';'`,
`expected '@app/iam/regen-widget/domain' to equal '@app/iam/regen-widget'`, and the cross-site
deep-equal) and the new frontend case in `cross-module-barrel-imports.test.ts`
(`expected … to include 'from '../../regen-gadget''`).

**Round 4 — per-render state.** A module-level counter appended to `render`'s output, and
value-dependent counters inside `buildFieldSchemaImports` and `buildBcRelationsModuleEntry`. Failed:
all eleven template cases of `regeneration-is-deterministic.test.ts` (each naming its own surface,
e.g. `GraphQL SDL differs between renders`), both derivation cases
(`field-schema relation imports differ between derivations`,
`Drizzle relations entry differs between derivations`) and both frontend cases
(`form component differs between renders`, `resolvers differs between renders`).

**Round 5 — `readOnly` suppresses the READ surface too.** The `isAllowProperty` gate changed from
`property.readOnly && !allowReadonly` to `property.readOnly`, so the flag also strips the property
from the GraphQL read type. Failed: `still reaches the read type in the SDL — readOnly restricts
writes, not reads` (`expected … to include 'code:'`). Worth recording: this was the ONLY failure in
the entire 2845-test suite under that mutation, which means no other test in the generator guarded
that a `readOnly` property stays READABLE.

A first attempt at round 4 used a `counter > 1` sentinel instead of the counter's value. It broke the
FIRST call only, so both derivation assertions still passed — and that is worth recording: the
sentinel form is a mutation that does not mutate, not a weakness of the test. The value-dependent
form failed both, as it must.
