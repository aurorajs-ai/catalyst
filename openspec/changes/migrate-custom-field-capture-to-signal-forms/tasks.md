TDD is active for every hand-written task (red → green → refactor, per `superpowers:test-driven-development`). Frontend runner: `pnpm --filter aurora-front test -- src/@aurora/components/custom-field-capture-form`. Generator runner: `pnpm cli:test`. Generated fixture files are never TDD'd.

## 1. Setup

- [x] 1.1 From the worktree root run `bash scripts/worktree-link.sh`, `pnpm install` and `pnpm --dir packages/cli install`. Verify that `pnpm --filter aurora-front test -- src/@aurora/components/custom-field-capture-form` and `pnpm cli:test` both run green on the untouched branch; that green run is the baseline.

## 2. Characterization of the submitted set (D3, AC#4) — FIRST

- [x] 2.1 Write the characterization case table and its spec against the CURRENT component's `submissionValues()`. Put the table in a shared fixture next to the spec, so task 3.1 reuses it unchanged. The table has these rows:
  - no changes (no required definition);
  - partial change among several persisted values;
  - a persisted text cleared to `''` and to `'   '` (both sent as `null`);
  - a required definition seeded with a persisted value and left untouched;
  - a required boolean left `false` on create;
  - an untouched optional boolean on create.

  Verify that it passes on today's code. It is a characterization test, so green-on-current is the expected first state. Record the command output.

  Evidence: re-run against the PRE-migration commit (`e7d37d07c`, via a temporary detached worktree) — `pnpm --filter aurora-front test --include 'src/@aurora/components/custom-field-capture-form/**/*.spec.ts'`: `Test Files 5 passed (5)`, `Tests 42 passed (42)`.

## 3. Pure `lib/` functions

- [x] 3.1 RED: add `lib/build-custom-field-submission.spec.ts`, driven by the 2.1 table, calling `buildCustomFieldSubmission(definitions, value, seed)`. Verify it fails (function missing).
- [x] 3.2 GREEN: implement `lib/build-custom-field-submission.ts` with exactly the current rules: content-diff against the seed via `areCustomFieldCaptureValuesEqual`, OR required-and-present, and blank string → `null`. Verify that 3.1 and 2.1 are both green.
- [x] 3.3 RED: add `lib/merge-custom-field-capture-model.spec.ts` with 3 cases:
  - the previous value is kept for a surviving key;
  - a new key takes its SEED value, including a persisted value (not the empty default);
  - a vanished key is dropped.

  Verify it fails.
- [x] 3.4 GREEN: implement `lib/merge-custom-field-capture-model.ts` (result keys = seed keys; previous value when present, else seed value). Verify 3.3 is green.
- [x] 3.5 RED: add `lib/custom-field-capture-entry-schema.spec.ts`. It mounts a `form()` over `{ customFieldValues: Record<…> }` in an injection context, with `applyEach(path.customFieldValues, customFieldCaptureEntrySchema(definitionsById))`, and asserts:
  - required text empty or whitespace → `required` error;
  - required multiselect `[]` → `required` error;
  - required boolean `false` and number `0` → no error;
  - select with an option outside the catalog → `customFieldOption` error;
  - number beyond `scale` → no error;
  - swapping the definitions signal (a definition turns required) changes the errors without rebuilding the form;
  - a key added to the model late gets its rules;
  - a removed key leaves the form valid.

  Verify it fails.
- [x] 3.6 GREEN: implement `lib/custom-field-capture-entry-schema.ts`. Both rules are custom `validate()` rules that read the definition via `ctx.key()`: `required` reuses `isCustomFieldValueMissing`, and `customFieldOption` reuses `isOptionMember`. The built-in `required()` is NOT used (design D6). Verify 3.5 is green.
- [x] 3.7 Export the three new functions from `index.ts` and remove nothing still used. Verify with `pnpm hr:lint-barrels` and a green scoped test run.

## 4. Presentational component (D1, D2, D6, D7; AC#1, AC#2, AC#6)

- [x] 4.1 RED: rewrite `custom-field-capture-form.component.spec.ts` around a minimal test host. The host owns `form()` with `applyEach` + `customFieldCaptureEntrySchema`, a `disabled()` rule driven by a signal, and binds `<au-custom-field-capture-form [fields]="signalForm.customFieldValues" [groups]="groups()">`. Assert through the HOST form and the DOM:
  - one section per group;
  - a required field's error renders under its control;
  - typing into a text or number control updates the host model, and clearing a number writes `null`;
  - the host form becomes invalid or dirty from a custom field;
  - with the subtree disabled, an empty required custom field leaves the host form valid and not dirty.

  Drop the old tests of `valid()`, `dirty()` and `submissionValues()` on the component; their behavior is now covered by 2.1, 3.x and this spec. Verify it fails against the current component.
- [x] 4.2 GREEN: make the component presentational. Its inputs are `fields` (the record's `FieldTree`) and `groups`, and the `values` input is removed. The internal model, `valid`, `dirty` and `submissionValues` are removed, and so are the typed readers and the `on*Input` handlers. Every control binds `[formField]` with a scoped cast per `@case`, and each field renders its own `errors()`. Keep `provideValidationMessages({ customFieldOption })`. Verify that 4.1 and all scoped tests are green.
- [x] 4.3 Rewrite the class JSDoc and `@example` per design D7:
  - describe the presentational contract and the host-owned record, schema, gate and submission;
  - state NG8118 as the real reason Signal Forms was not used before, and that `applyEach` avoids enumerating keys;
  - do not claim that a field for a missing key fails;
  - leave no "gate on `customFields.valid()`" instruction.

  Also refresh the now-stale comments in `build-custom-field-capture-model.ts` and `custom-field-capture-value-equality.ts` that describe the component's own model or `dirty()`. Verify by reading the diff against spec requirement "The capture component documents its presentational contract".

## 5. Generator templates (D1–D4, D8; AC#3, AC#5, AC#7)

- [x] 5.1 RED: update `packages/cli/test/helpers/typecheck-rendered-frontend.ts` ambients:
  - `@angular/forms/signals` gains `applyEach`, `validate` and a `FieldTree`-typed record child;
  - `@aurora` gains `customFieldCaptureEntrySchema`, `buildCustomFieldSubmission`, `mergeCustomFieldCaptureModel`, `buildCustomFieldCaptureModel` and `CustomFieldCaptureValue`;
  - `CustomFieldCaptureForm` loses `valid`, `dirty` and `submissionValues`.

  Then update `custom-field-value-form.test.ts` and `custom-field-value-and-encrypted-form.test.ts` to the new contract. For the form AND the form-embed, assert that:
  - the model declares `customFieldValues`, and the schema has `applyEach(path.customFieldValues, …)`;
  - the host model is a `linkedSignal({ source, computation })` that merges on a definitions-only change;
  - `<au-custom-field-capture-form [fields]=… [groups]=…>` is rendered without `#customFields` or `[values]`;
  - no `customFieldsValid`, `customFieldsDirty` or `viewChild(CustomFieldCaptureForm)` is emitted;
  - every `save.emit` payload carries `customFieldValues: buildCustomFieldSubmission(…)`;
  - no payload spreads a value that still contains the raw record (D8).

  For the form with `isI18n`, assert `disabled(path.customFieldValues, { when: () => this.disableNotI18nFields() })` and that the payload still omits `customFieldValues` while translating. For view-frame, view-frame-tabbed and all 3 dialog-frame buttons, assert that the Save gate of a `hasCustomFields` module (with and without `isI18n`) equals the non-custom-field gate. Keep the three real-`ts.Program` typecheck tests. Verify that `pnpm cli:test` fails on exactly these tests.
- [x] 5.2 GREEN: update `__module_name__-form.component.ts.eta`:
  - model type and `linkedSignal({ source, computation })`, where `source` carries `initial()`, `editLang()` when embedded-i18n, and the definitions (design D4);
  - `customFieldDefinitionsById`, `customFieldSeed` and the schema's `applyEach`, plus `disabled()` when `isI18n`;
  - the imports (`applyEach` and `disabled` from `@angular/forms/signals`; the new `@aurora` exports; drop `viewChild`);
  - `submit()` destructures `customFieldValues` out of the model once, before the other destructurings, and every branch uses `buildCustomFieldSubmission` (via `customFieldValuesEmit`);
  - the section is bound with `[fields]`.

  Keep the `<fieldset [disabled]>` wrapper for now; task 6.4 decides whether it goes. Follow `eta-templating` whitespace rules. Verify the form-side tests of 5.1 are green.
- [x] 5.3 GREEN: apply the same changes to `__module_name__-form-embed.component.ts.eta`, all 10 `customFieldValues` sites (no `disabled()`: the embed has no `disableNotI18nFields`). Verify the embed-side tests of 5.1 are green.
- [x] 5.4 GREEN: collapse the Save gate in `partials/form/view-frame.eta`, `view-frame-tabbed.eta` and `dialog-frame.eta` (3 buttons) to the single non-custom-field expression. Delete the `ccHasCustomFields`/`dcHasCustomFields` variables and their obsolete comments. Verify that `pnpm cli:test` is fully green.

## 6. Regenerate fixtures and verify in the app

- [x] 6.1 Run `pnpm cli:build`, then `node <worktree>/packages/cli/bin/run.js generate front module --name=fixture/custom-field-parent --force` and the same for `fixture/custom-field-child`. Reconcile every `.origin` pair per `.claude/skills/catalyst-cli/references/origin-conciliation.md`: relevance first, and do not adopt unrelated drift. Verify that `git status` shows no leftover `.origin` file and that the diff is limited to custom-field wiring and the Save gates.
- [x] 6.2 Run `pnpm --filter aurora-front build`. Verify it exits 0 with no NG8118 or template type error in the fixture forms.
- [x] 6.3 Run the app (`pnpm dev`) and check each item on the fixture screens:
  - (a) parent create: an empty required custom field disables Save, and filling it enables Save;
  - (b) parent edit: persisted values show after the catalog loads, and a static value typed before the catalog arrived survives;
  - (c) parent translation (non-base locale): the custom-field controls are disabled, including date, select, multiselect and switch, and Save enables after editing a translatable field even with an empty required custom field;
  - (d) child dialog and child embedded in the parent grid: create with a custom value persists it.

  For (c), check the controls with the `<fieldset>` temporarily removed from the generated parent form, then restore it. Verify with screenshots or a network capture of the payloads.

  Evidence: session screenshots, not committed (the network payloads below are the durable evidence) — `6.3a-1-create-empty-disabled.png`, `6.3a-2-create-filled-enabled.png`, `6.3a-3-create-forbidden-toast.png`, `6.3a-4-list-after-create.png`, `6.3b-1-edit-static-value-survives-catalog.png`, `6.3c-1-translation-all-disabled-empty-required.png`, `6.3c-2-translation-save-enabled-despite-empty-required.png`, `6.3c-3-translation-disabled-without-fieldset.png`, `6.3d-1-child-dialog-create.png`, `6.3d-2-child-embedded-create.png`. Captured network payloads: parent create — `{"code":"T184-P1","name":"T184 Parent One","customFieldValues":[{"definitionId":"e0c1838e-…","value":"hello"}]}`; child create via the embedded grid — `customFieldValues:[{definitionId:"e0c1838e-…",value:"child-hello"}]`; the translation save omitted `customFieldValues` entirely.
- [x] 6.4 If 6.3(c) showed that `disabled()` alone disables every control, remove the `<fieldset [disabled]>` wrapper. First change the generator test of 5.1 (red), then `__module_name__-form.component.ts.eta` (green), then rebuild and regenerate the parent. If any control ignored it, keep the wrapper and name the control in the PR description. Verify that `pnpm cli:test` is green and that 6.3(c) still holds.

  Evidence: `pnpm cli:test` green after the template change (3298 passing, 0 failing); session screenshot, not committed — `6.4-post-regen-translation-disabled-no-fieldset.png` (translation-mode controls stay disabled after the `<fieldset>` wrapper was removed and the parent module regenerated).

## 7. Packager mirror

- [x] 7.1 Run `node scripts/packager/publish.mjs` and commit the regenerated `packages/cli/src/templates/frontend/application/src/@aurora/components/custom-field-capture-form/**` without hand edits. Verify the packager drift tests (`scripts/packager/*.test.mjs`) pass.

## 8. Verification and close

- [x] 8.1 Run Prettier on the changed files of `frontend/` and `packages/cli/`, then `pnpm hr:lint-barrels`. Verify both are clean.
- [x] 8.2 Run the scoped frontend tests and `pnpm cli:test` once more. Verify both are green.
- [x] 8.3 SPEC CONFORMITY, in fresh context, with a read-only verifier (Read/Grep/Glob plus Bash for scoped tests only). Walk every requirement and scenario of `specs/custom-field-value-frontend/spec.md` and classify each as implemented, partial or missing, with file:line and the covering test. Checked boxes here do not count as evidence. Any partial or missing item goes back to implementation before 8.4.
  Evidence: fresh read-only verifier: 30 items, 0 missing; its 4 partial items (untested host linkedSignal, sticky dirty, stale JSDoc, AC#4 pre-migration run) were fixed in 4439754ec, bec750a4e, efa64ab94 and c53903a14.
- [x] 8.4 `judgment-day` (Complex): two blind judges over the change's diff, the orchestrator verifies every severe finding, fixes are applied, then one scoped re-judge. Each judge checks test quality: would each new test FAIL if the logic it covers broke? Add `/code-review high` only if the session runs in Framework mode. Verify the final verdict is recorded.
  Evidence: two blind judges (round 1: 2 verified real warnings, 3 verified suggestions, 0 critical), fixes applied, scoped re-judge: all 5 ledger items resolved. `/code-review high`: 10 candidates, 4 verified (test assertion, false helper comment, comment provenance) and fixed in cc99b5bf3, re-judged clean. JUDGMENT: APPROVED.
- [x] 8.5 Tick T-184's 7 acceptance criteria with evidence (file:line or test name):
  - AC#1 → 3.5/3.6 and 5.2 (`form()` + `applyEach` over the record, no keys enumerated);
  - AC#2 → 3.5/3.6 (rules read the definition via `ctx.key()` from the catalog signal);
  - AC#3 → 5.1/5.4 (one gate, the host `signalForm` only);
  - AC#4 → 2.1/3.1 (same case table, green before and after);
  - AC#5 → 3.3/3.5 and 6.3(b);
  - AC#6 → 4.3;
  - AC#7 → 5.1–5.4 (`pnpm cli:test` green, template change covered by generator tests).

  Then open the PR to `main` per `superpowers:finishing-a-development-branch`. Verify that the PR is open and that every AC is checked.
