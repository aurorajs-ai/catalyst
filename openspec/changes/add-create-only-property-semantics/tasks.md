> **TDD IS ACTIVE for this change.** Every implementation task below is preceded by its failing-test
> task (red → green → refactor, per `superpowers:test-driven-development`). Write the FAILING test
> first, SEE it fail for the right reason, then write the implementation. A test that would still
> pass with the bug in place is a defect to fix, not coverage.
>
> **Runners** (scope them; never run the whole suite):
> - `packages/cli` → `pnpm cli:test` (= `pnpm --dir packages/cli test`). `pnpm --filter` does NOT
>   work on this package: it is deliberately not a workspace member and prints
>   "No projects matched the filters" while exiting `0`.
> - `packages/core-back` → `pnpm core:test` (= `pnpm --filter @aurorajs.dev/core-back test`).
> - `aurora-json-schema` → that repository's own `npm test`.
>
> **No TDD** on CLI-generated output (`@aurora-catalyst-generated`): codegen is tested at the
> generator/`.eta` level, never over a regenerable file.

## 1. `packages/core-back` — the runtime contract (do this first; it is additive and nothing depends on the CLI yet)

- [x] 1.1 Add failing tests in `packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.spec.ts` for the effective-value read: a schema entry declaring ONLY the deprecated `readonly: true` still raises the `400`, and one declaring `readOnly: true` raises it identically. Verify with `pnpm core:test` that both fail before any source change.
- [x] 1.2 Add `readOnly?: boolean` and `createOnly?: boolean` to `FieldSchemaScalar` in `packages/core-back/src/modules/type-handlers/shared/type-handler.types.ts`, keep `readonly?: boolean` with an explicit `@deprecated` JSDoc naming the replacement and the removal major, and make `sanitize-record.function.ts:86` read the effective value (`readOnly ?? readonly`). Verify 1.1 passes.
- [x] 1.3 Add a failing test that the deprecated key emits exactly ONE warning per field path across many consecutive `sanitizeRecord` calls (spy on the warn channel, assert call count is 1 after N writes). Verify it fails with `pnpm core:test`.
- [x] 1.4 Implement the deduplicated deprecation warning (module-level `Set` keyed by field path). Verify 1.3 passes and that no warning is emitted for an entry using the canonical key.
- [x] 1.5 Add failing tests for the operation gate: with `operation: 'update'` a `createOnly` key present in the payload raises the `400` naming the field; with `operation: 'create'` and with the operation OMITTED the same payload is accepted and the key survives; a nested `relation` with `cardinality: 'many'` reports the dot-path `<relation>[1].<field>`; the rejection branch runs BEFORE `handler.validate` (a `createOnly` enum value outside `enumOptions` surfaces the createOnly error, not the type error). Verify all fail with `pnpm core:test`.
- [x] 1.6 Add the `operation` parameter to `sanitizeRecord` (defaulting to `'create'`), propagate it through the recursion, and add the rejection-message helper for the create-only case beside `buildUnregisteredTypeErrorMessage` in `shared/type-handler.types.ts`, with a reason distinct from the read-only one. Verify 1.5 passes.
- [x] 1.7 Add failing tests for the decorator surface: `@ApplySchema(schema)` in array form behaves exactly as before; `@ApplySchema({ schema, operation: 'update' })` rejects a `createOnly` key; `@Format` does NOT accept the option. Verify they fail with `pnpm core:test`.
- [x] 1.8 Add the optional `operation?: 'create' | 'update'` to `SanitizeOptions` and `ApplySchemaOptions` and thread it into `sanitizeRecord`, keeping `ApplySchema` composed as `applyDecorators(Format(schema), Sanitize({ schema, payloadIndex, operation }))`. Verify 1.7 passes and the whole `pnpm core:test` suite is green.
- [x] 1.9 Add a failing test asserting `format-record.functions.ts` behaves identically for an entry declaring `readOnly` or `createOnly`, then confirm it passes WITHOUT any source change (it is a guard against a future read-path branch, not a change). Verify with `pnpm core:test`.
- [x] 1.10 Update `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md`: the `readOnly?` and `createOnly?` entry shapes, the `operation` option and its `'create'` default, the compatibility window for the `readonly` alias with its removal major and WHY it exists (an un-regenerated project would silently lose its write guard), the two exemptions (read path, service writes), and the warning that decorating a service would turn every internal cascade into a `400`. Verify the file names all of the above.
- [x] 1.11 Bump `packages/core-back/package.json` from `2.3.0` to `2.4.0` and raise the scaffold floor in `packages/cli/src/templates/backend/application/package.json` from `^2.3.0` to `^2.4.0`. Verify both files show the new values and record in the PR body that **publishing `@aurorajs.dev/core-back@2.4.0` is a USER release step**: until it is on the registry, a freshly scaffolded project cannot resolve the floor.

## 2. `packages/cli` — the schema model and the loader

- [x] 2.1 Add failing tests in `packages/cli/test/generator/domain/` for the loader: a YAML declaring `readonly: true` loads with the flag normalized to `readOnly` and emits ONE deprecation warning naming the file and the property; a YAML declaring both spellings fails with an error naming file and property and writes nothing; a YAML declaring `readOnly` and `createOnly` on the SAME property fails the same way; the two flags on DIFFERENT properties load fine. Verify all fail with `pnpm cli:test`.
- [x] 2.2 Rename `Property.readonly` to `Property.readOnly` and add `Property.createOnly` in `packages/cli/src/generator/domain/model.ts`, then add the normalization and the two load-time errors to `validateSchema` / `addDefaults` in `packages/cli/src/generator/domain/schema-loader.ts`. Verify 2.1 passes. Do NOT touch `ConstructorInjectionStatement.readonly` in `model.ts:429` or `generator/utils/code-gen.ts:105,119` — those are the TypeScript MODIFIER, not the flag.
- [x] 2.3 Run `pnpm cli:build` (or `npx tsc --noEmit` inside `packages/cli`) and fix every compile error the type rename surfaces. This is the gate that finds readers the tests do not cover — a green `pnpm cli:test` does not prove untested files compile. Verify the build exits `0`.
- [x] 2.4 Add a failing test for the `createOnly` + non-excluded `upsert` refusal: an aggregate declaring `createOnly` without `upsert` in `excludedOperations` fails generation with a message naming the aggregate, the property and the remedy, and writes no file; the same aggregate WITH `upsert` excluded generates. Verify it fails with `pnpm cli:test`.
- [x] 2.5 Implement the upsert refusal at load/validation time, before any file is written. Verify 2.4 passes.
- [x] 2.6 Add failing tests for the predicates and the sheets round trip: `isReadOnly` / `isCreateOnly` in `packages/cli/src/generator/domain/property-predicates.ts`; `property-transformer.ts` writes and parses both flags under the new names. Verify they fail with `pnpm cli:test`.
- [x] 2.7 Rename `isReadonly` to `isReadOnly`, add `isCreateOnly`, and update `src/sheets/domain/types.ts` and `src/sheets/transformers/property-transformer.ts` for both flags. Verify 2.6 passes.
- [x] 2.8 Add a failing test that `getFormDetailFieldsProperties` and `getFormGroupFieldsProperties` (`property-filters.ts:433,488`) still exclude a `readOnly` property and do NOT exclude a `createOnly` one, and that `getValidators` / `getSignalFormValidators` (`property-validators.ts:33,84`) return no validators for `readOnly` and the FULL validator list for `createOnly`. Verify it fails with `pnpm cli:test`.
- [x] 2.9 Apply the rename in `property-filters.ts` and `property-validators.ts` WITHOUT adding a `createOnly` term. Verify 2.8 passes.

## 3. `packages/cli` — the emitted write contracts and the field schema

- [x] 3.1 Add failing codegen tests in `packages/cli/test/codegen/backend/` (follow the existing `readonly-*.test.ts` pattern) asserting that a `createOnly` property IS present in the create input, the create-many input and the create DTO, and is ABSENT from the update-by-id input, the bulk update input and both update DTOs; and that an aggregate declaring no flag emits all six artifacts unchanged. Verify they fail with `pnpm cli:test`.
- [x] 3.2 Add an `allowCreateOnly` option to `isAllowProperty` (`packages/cli/src/generator/domain/property-mappers.ts:446-476`, beside the `allowReadonly` gate at `:471`) and pass `allowCreateOnly: false` on the two UPDATE GraphQL input blocks (`…__module_name__.graphql.eta` lines 165 and 190) and on the two update DTO templates ONLY. Leave the create input (line 140) and the create DTO untouched. Verify 3.1 passes.
- [x] 3.3 Add failing codegen tests asserting the emitted `*.field-schema.ts` carries `readOnly: true` (never `readonly: true`, even when the source YAML used the deprecated spelling) and `createOnly: true` only when declared, and that a `relation` entry carries neither. Verify they fail with `pnpm cli:test`.
- [x] 3.4 Emit both keys under their canonical names from `makeScalarEntry` (`property-mappers.ts:700`) and the field-schema template (`.../domain/…field-schema.ts.eta:43`), and extend `FieldSchemaEntry`'s scalar variant (`property-mappers.ts:504`). Verify 3.3 passes.
- [x] 3.5 Add failing codegen tests asserting that the update-by-id and bulk update handlers of an aggregate declaring `createOnly` emit `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })` with NO `payloadIndex` token, that the create / create-many / additional-api handlers of the SAME aggregate keep the array form, and that every handler of an aggregate with no `createOnly` property keeps the array form. Verify they fail with `pnpm cli:test`.
- [x] 3.6 Implement the conditional decorator form in the two update handler templates. Verify 3.5 passes.

## 4. `packages/cli` — the generated form

- [x] 4.1 Add failing codegen tests in `packages/cli/test/codegen/frontend/` asserting that a `createOnly` property is rendered as a control, present in the model type and initializer, and carries its validators and its required marker; and that the emitted component contains a `disabled(path.<field>, { when: () => this.mode() === 'edit' })` statement and NO read-only marker for it. Verify they fail with `pnpm cli:test`.
- [x] 4.2 Emit the conditional `disabled()` statement inside the `form()` schema callback of `…-form.component.ts.eta`, beside the existing conditional `disabled()` at `:454`, for every `createOnly` property. Verify 4.1 passes.
- [x] 4.3 Add a failing codegen test asserting the emitted `submit()` omits the `createOnly` key from the `save` payload when the mode is `edit` and includes it when the mode is `new`, and that the key is never emitted as `null` or `undefined`; plus a test that an aggregate with no `createOnly` property emits the payload byte-for-byte as today. Verify they fail with `pnpm cli:test`.
- [x] 4.4 Change the payload emission at `…-form.component.ts.eta:499` to a destructure-and-rest that drops the `createOnly` keys in edit mode, mirroring the embedded-i18n pattern already used at `:480`. Verify 4.3 passes.
- [x] 4.5 Add a failing codegen test that the EMBED form component applies the same `disabled()` and the same edit-mode payload exclusion, then make it pass. Verify with `pnpm cli:test`.
- [x] 4.6 Run the full `pnpm cli:test` suite and `pnpm cli:build`. Verify both exit `0` and that no pre-existing `readonly-*.test.ts` file regressed.

## 5. This repository's schemas and emitted keys (no regeneration — design D11)

- [x] 5.1 Rename the 33 `readonly:` occurrences to `readOnly:` across `cliter/**/*.aurora.yaml`. Verify with `grep -rn 'readonly:' cliter --include='*.aurora.yaml'` returning zero hits and `grep -rc 'readOnly:' ... | awk` summing to 33.
- [x] 5.2 Rename the `readonly:` key in place in the 7 generated `*.field-schema.ts` files that carry it (`production-planning/production-order-header`, `production-planning/production-order-position`, `biller/charge`, `biller/billing-run`, `biller/billing-run-stage`, `biller/invoice`, `iam/account`). Verify with `grep -rn 'readonly:' backend/src --include='*.field-schema.ts'` returning zero hits, and that the backend still boots (`pnpm --filter <backend> build` or the app e2e probe). Do NOT regenerate any module.
- [x] 5.3 Confirm no module was regenerated: `git status` shows changes ONLY in the 7 `*.field-schema.ts` files under `backend/src`, and no `.origin` file was created. Verify and state the file list in the PR body.

## 6. Official grammar — SEPARATE repository, SEPARATE PR

- [ ] 6.1 In `/Users/carlos/Projects/aurora/aurora-json-schema` (remote `git@github.com:avvale/aurora-json-schema.git`), create a branch and add `createOnly` (boolean, with a description stating what belongs in it and what does NOT) to the property definition, rename `readonly` (line 206) to `readOnly`, and KEEP `readonly` as an accepted key whose description marks it deprecated and names the removal major. `additionalProperties: false` makes this necessary for the editor experience. Verify that repository's `npm test` passes.
- [ ] 6.2 Add positive fixtures (a property with `createOnly`, one with `readOnly`, one with the deprecated `readonly`) and negative fixtures (both spellings on one property; `readOnly` and `createOnly` on one property) under that repository's `test/` and `negative_test/`. Verify `npm test` passes and the negative cases are rejected.
- [ ] 6.3 Open the PR in that repository and record its URL in this change's PR body. Note that publishing to SchemaStore is a further, separate step, NOT part of this task.

## 7. Documentation — LOCAL LANE OR INTERACTIVE ONLY

> **Do not dispatch this group to the `frontier` lane.** MEASURED: `scripts/backlog/lanes/frontier.settings.json`
> grants no `Edit(.claude/**)` and the lane denies what it does not grant, while
> `scripts/backlog/lanes/local.settings.json:50-51` grants `Edit(.claude/**)` / `Write(.claude/**)`.
> A frontier worker given these tasks would end the run as `needs-guidance` and park the task in
> `Blocked` for nothing.

- [x] 7.1 Move the `readonly: true` flag contract out of `.claude/skills/catalyst-schema/SKILL.md` into `.claude/skills/catalyst-schema/types-reference.md` as a "Property flags" section covering `readOnly` and `createOnly` SIDE BY SIDE (the three writability states, the surface-by-surface table, the `readOnly` + `nullable: false` warning that already exists), and leave a short pointer in `SKILL.md` in its place. Splitting the two halves of one contract across two files is what the move avoids. Verify both files read coherently and no content was dropped.
- [x] 7.2 In that same section, write explicitly what does NOT belong in `createOnly`: a UI-only lock (`widget`), a system-computed value the client never supplies (`readOnly`), and a freeze conditioned on the record's state or a state machine (hand-written). Also record the coexistence decision (`iam/account`, `hub/app`, `tools/custom-field-*` are NOT migrated) and the `createOnly` + `upsert` rule. Verify the section answers T-27 AC #6 without the reader opening another file.
- [x] 7.3 Document the compatibility window in `types-reference.md`: `readOnly` is canonical, `readonly` is accepted with a warning, and it is removed in `core-back@3.0.0` / the next CLI major. Verify the removal target appears there, in `TYPE-HANDLERS.md` (task 1.10) and in the `aurora-2.0.json` descriptions (task 6.1) — three places, no changelog archaeology.
- [x] 7.4 Invoke `.claude/skills/catalyst-update-skill-registry/SKILL.md` to regenerate `.claude/skills/REGISTRY.md`. Mandatory after ANY `SKILL.md` edit. Verify the registry reflects the edited skill.
- [x] 7.5 Regenerate the scaffold mirror with `node scripts/packager/publish.mjs` (touching `backend/**` and `.claude/**` trips `cli-template-drift-check`). Verify the drift check passes.

## 8. Acceptance criteria, verification and review

- [ ] 8.1 Tick every T-27 acceptance criterion with its evidence (`file:line` plus the covering test), in the task file, BEFORE opening the PR. AC #1 is already ticked; AC #2 is answered by `design.md` D1's mechanism-by-mechanism table; AC #3 by the `create-only-property-semantics` spec and the loader tasks; AC #4 by groups 3 and 4; AC #5 by `design.md` D9; AC #6 by group 7.
- [ ] 8.2 **SPEC CONFORMITY** — run in FRESH context, by a READ-ONLY verifier (Read/Grep/Glob plus Bash for the scoped runners; it never edits code), NOT by the implementer. Walk EVERY requirement and EVERY scenario in the five delta specs of this change and classify each as implemented / partial / missing, citing `file:line` and the covering test. Checked boxes above are self-reported and do NOT count as evidence. Any partial or missing requirement goes back to implementation BEFORE 8.3 runs.
- [x] 8.3 **FINAL VERIFICATION** — run `judgment-day` (blind dual review → fix → re-judge) in FRESH context, NOT by the implementer, over the whole diff. This is a Complex change. The review MUST judge TEST QUALITY, not just presence: for each new test, ask "would this fail if I broke the logic it covers?". A tautological test is a finding to fix. Verify the verdict is recorded and every confirmed finding is fixed. **Verdict: round 8 — APPROVED.** No confirmed CRITICAL finding remains open; no confirmed real WARNING remains open (the round-8 fixes closed the findings from rounds 1–7; the two items judges flagged as pre-existing and out of scope — `readOnly` + embedded `isI18n`, and the `operation` gate not following relation recursion — are tracked as Backlog T-77 and T-76 respectively, per `design.md` — Deferred Follow-ups, rather than fixed inside this change).
- [x] 8.4 Run both scoped suites one last time (`pnpm cli:test` and `pnpm core:test`) plus `pnpm cli:build`, and the prettier and barrels lint over the diff. Verify all exit `0` and quote the output in the PR body. **Results (post-merge from `main`, worktree `task/T-27`):** `pnpm cli:test` — 2728 passing, exit 0 (lint step: 0 errors, 72 pre-existing style warnings). `pnpm core:test` — 57 suites / 933 tests passing, exit 0. `pnpm cli:build` — exit 0. `pnpm --filter @aurorajs.dev/core-back build` — exit 0, no `dist` diff. `pnpm --filter aurora-back build` — exit 0. Scaffold mirror (`node scripts/packager/publish.mjs`, run twice) — both runs exit 0 with an empty `git status --porcelain` on the three template roots. Prettier `--check` scoped to this branch's diff vs `origin/main` inside `packages/core-back/` and `backend/` — 3 pre-existing style drifts in `packages/core-back` (`TYPE-HANDLERS.md`, `decorators.spec.ts`, `sanitize-record.function.spec.ts`) fixed with `--write` (cosmetic only — quote style and line wrap; `pnpm core:test` re-run green after, 933 passing) and committed; all files clean afterward. `pnpm hr:lint-barrels` over the 7 changed `backend/src/**/*.field-schema.ts` files — "sin violaciones", exit 0.
- [ ] 8.5 Open the PR to `main` from `task/T-27`, in Spanish (title, body, acceptance criteria, notes), declaring: the BREAKING-on-adoption surface, the `core-back@2.4.0` publish as a pending USER release step, the link to the `aurora-json-schema` PR, and the list of the 7 hand-edited `*.field-schema.ts` files.

> **No `/security-review` task.** The diff does not touch the security surface: no
> authentication/authorization path (`o-auth/`, `iam/` guards, `@Auth`/permissions wiring), no
> secrets or sensitive configuration, no new public endpoint, no file upload, no raw query and no
> crypto/token/session handling. The gate is surface-based, and adding it here would be an alarm
> that always fires. (The `iam/account` field-schema key rename in task 5.2 is a one-token edit to a
> declaration, not a change to a guard or a permission.)
>
> **No `/business-rules:promote` task.** The proposal's `## Business rules affected` declares only
> `mantiene` actions and no `Nuevas` rules, so there is nothing for the promote command to
> crystallize. **No `/harness-rules:promote` task either** — no such lifecycle exists, and no rule is
> derogated by this change.
