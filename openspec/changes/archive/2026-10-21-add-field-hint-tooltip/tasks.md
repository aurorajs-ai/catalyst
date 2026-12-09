## 1. Setup

- [x] 1.1 From the worktree root run `bash scripts/worktree-link.sh`, `pnpm install` and `pnpm --dir packages/cli install`; verify `pnpm --dir packages/cli test` passes before any change (baseline green, goldens included)

## 2. Model and translation seeding (TDD)

TDD IS ACTIVE: write the failing test first, see it fail, then implement. Scoped runner: `pnpm --dir packages/cli exec mocha --forbid-only "<test file>"`; full suite `pnpm --dir packages/cli test`.

- [x] 2.1 Add `hint?: { text: string; example?: string }` to `PropertyWidget` in `packages/cli/src/generator/domain/model.ts` (design D6, with a doc comment saying the values are i18n seeds); verify the package type-checks (`pnpm --dir packages/cli exec tsc --noEmit`)
- [x] 2.2 RED: extend `packages/cli/test/generator/engine/code-writer/code-writer-translations.test.ts` with the scenarios of "Hint translation keys are seeded add-if-missing": text + example seeds `<Field>Hint`, `<Field>Example` and `Example` = `Example` in both `en` and `es`; a text-only hint seeds only `<Field>Hint`; existing `<Field>Hint` / `Example` values survive a changed YAML text with no write; a property without a hint seeds nothing. Verify the new cases fail
- [x] 2.3 GREEN: seed the hint keys in `generateFrontTranslations` (`code-writer.ts`) after the label and enum-option keys and before the group titles (design D3); verify 2.2 passes and the existing translation tests and JSON goldens are unchanged

## 3. Form markup and imports (TDD)

Read `packages/cli/.claude/skills/eta-templating/SKILL.md` before editing any `.eta` (slurp tags, Rule 4b for comments in JS blocks, Rule 4c for output inside the `template:` literal).

- [x] 3.1 RED: write `packages/cli/test/codegen/frontend/field-hint.test.ts` (modelled on `required-marker.test.ts` plus form-level renders) covering every scenario of "A declared hint renders an info trigger beside the field label": varchar with text + example (row, label unchanged, `#serviceHelp` template, `Example` line, trigger with `aria-label`, `[hlmTooltip]` and `lucideInfo`, no YAML text in the output); text-only hint (no `<span class="block">`); boolean (switch stays inside the label, trigger is a sibling outside it); a `select` relationship; a non-nullable `encrypted` field keeping its mode-dependent asterisk; `description` + `example` without `widget.hint` emits the bare label; a dialog-mode module renders the hint in the form-embed; the rendered component parses with `ts.transpileModule` and no diagnostics. Verify it fails
- [x] 3.2 GREEN: add the hint branch to `packages/cli/src/templates/codegen/partials/form/field-label.eta` and to `partials/fields/boolean-field.eta` (design D4: label, template, trigger in that order inside `<div class="flex items-center gap-1">`; the no-hint branch untouched); verify 3.1 passes for the markup cases and the render has no stray blank lines
- [x] 3.3 RED: add to `field-hint.test.ts` the scenarios of "Tooltip imports are emitted only when a rendered field declares a hint" for both `__module_name__-form` and `__module_name__-form-embed`: `HlmTooltipImports`, `NgIcon`, `provideIcons`, `lucideInfo` imported, `HlmTooltipImports` and `NgIcon` in `@Component.imports`, `providers: [provideTranslocoScope('<bc>'), provideIcons({ lucideInfo })]`; a hint only on an `isDetailHidden` property imports none and keeps the providers line as today. Verify it fails
- [x] 3.4 GREEN: add `hasHintField` over `emittedFormFields` and its gated entries in `importsArray`, `componentImports` and `providers` to `frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` and `__module_name__-form-embed.component.ts.eta` (design D5); verify 3.3 passes
- [x] 3.5 Run `pnpm --dir packages/cli test`; verify it is green with NO golden, snapshot or baseline fixture edited (`git status --porcelain packages/cli/test` lists only the new and extended test files) — this is the AC3 proof (design D5)

## 4. Grammar in aurora-json-schema (external repository)

- [x] 4.1 Create a NEW worktree of `/Users/carlos/Projects/aurora/aurora-json-schema` on its own branch off `origin/main` (`git -C /Users/carlos/Projects/aurora/aurora-json-schema fetch origin` then `git -C /Users/carlos/Projects/aurora/aurora-json-schema worktree add -b feat/widget-hint <path> origin/main`); never work in the shared checkout (it is on `task/T-297`). Verify `git -C <path> branch --show-current` prints the new branch
- [x] 4.2 In that worktree add `hint` to `widgetDefinition.properties` of `aurora-2.0.json` (object, required `text` with `minLength: 1`, optional `example` with `minLength: 1`, `additionalProperties: false`, descriptions in English); add a hinted property with and without `example` to a positive fixture under `test/aurora-2.0/`, and `negative_test/aurora-2.0/invalid-widget-hint-missing-text.aurora.yaml` and `invalid-widget-hint-additional-property.aurora.yaml`, each starting with the schema pragma line. Do not run Prettier over the schema file. Verify with a throwaway Ajv strict-mode script in the session scratchpad (using that repo's `ajv` and `js-yaml`) that the positive fixtures pass, the two negative fixtures fail on the expected keyword, and the schema compiles in strict mode; then `npm test` there passes
- [x] 4.3 Commit on that branch (conventional commit), push and open its PR to `main`; verify the PR URL exists and record it in the T-250 PR description

## 5. Documentation and mirror

- [x] 5.1 Document `widget.hint` in `.claude/skills/catalyst-schema/front-presentation.md` (what it renders, `text`/`example`, derived keys `<Field>Hint`/`<Field>Example`/`Example`, the seed-only i18n contract, why `description` is never reused) and add it to the `widget` keys in `.claude/skills/catalyst-schema/types-reference.md` (design D7); verify the text matches the implemented behaviour and no `SKILL.md` changed (if one did, run the `catalyst-update-skill-registry` procedure)
- [x] 5.2 Regenerate the scaffold mirror with `node scripts/packager/publish.mjs` (never hand-edit `packages/cli/src/templates/monorepo/`); verify the two skill files appear updated in the mirror, `diff -r .claude/skills/catalyst-schema packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema` is empty, and `pnpm test:packager` passes

## 6. Migration of sap-pull-source (AC4)

Read `.claude/skills/catalyst-cli/SKILL.md` and `.claude/skills/catalyst-schema/SKILL.md` first. This group touches CLI-generated output: no TDD here; the behaviour is tested in groups 2 and 3.

- [x] 6.1 Declare `widget.hint` on the 20 fields of `blueprint/sap-integration/sap-pull-source.aurora.yaml` with the English texts and examples of `frontend/public/i18n/sap-integration/en.json` (`isActive` text only; the shared watermark texts repeated on each of their two fields) (design D8.1); verify 20 `hint:` entries and that each `text`/`example` equals its current English translation
- [x] 6.2 Run `pnpm cli:build`, then from the worktree root `node packages/cli/bin/run.js generate front module --name=sap-integration/sap-pull-source --force`; verify the run ends without error and list the pending `.origin` files with `node packages/cli/bin/run.js origin list --json`
- [x] 6.3 Reconcile the form's `.origin` file by file and hunk by hunk (design D8.3; never `origin accept` over a directory): the only expected semantic difference is the four per-field watermark keys; leave template drift out; if a non-tooltip hand customization appears, STOP and report `needs-guidance`. Revert `sap-integration.navigation.ts`, `sap-integration-icons.providers.ts` and any BC seed change unless it belongs to this change (design D8.5). Verify `git status` shows no `.origin` left and no unrelated BC-scope file modified
- [x] 6.4 i18n (design D8.4): in `frontend/public/i18n/sap-integration/es.json` replace the English seeds of `WatermarkDateHint`, `WatermarkTimeHint`, `CreationWatermarkDateHint`, `CreationWatermarkTimeHint` with the Spanish text of the old shared keys; delete `WatermarkHint` and `CreationWatermarkHint` from `en.json` and `es.json`. Verify both files parse, their `sap-pull-source` key sets are identical (`node -e` diff), and `grep -rn "WatermarkHint'\|CreationWatermarkHint'" frontend/src` returns nothing
- [x] 6.5 Verify the regenerated `sap-pull-source-form.component.ts` keeps the `@aurora-catalyst-generated` header, contains 20 `[hlmTooltip]` triggers whose keys all exist in both JSON files, and that a second run of the 6.2 command produces no `.origin` for the form (pure generator output); then run `pnpm --filter aurora-front exec prettier --check` on the touched frontend files and `pnpm hr:lint-barrels`
- [x] 6.6 Real-browser check: start the app with `pnpm dev` from the worktree (use the printed ports), open the sap-pull-source detail form, hover and keyboard-focus a varchar, a number, a date and the `isActive` triggers; verify each tooltip shows the hint and the example line (none for `isActive`) in English and Spanish, and that clicking the `isActive` icon does not toggle the switch

## 7. Verification gates

The change does not touch the security surface (no auth, guards, permissions wiring, secrets, endpoints, uploads, raw queries or crypto; the hint texts reach the page only through Transloco interpolation), so no `/security-review` task is scheduled.

- [x] 7.1 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario of `specs/frontend-module-generator/spec.md` and the four T-250 acceptance criteria; classify each as implemented / partial / missing with file:line and the covering test (checked boxes are not evidence). Any partial or missing item returns to its task before 7.2
- [x] 7.2 `judgment-day` with two blind judges over the full diff (the change is Complex), orchestrator verifies every severe finding, fixes, one scoped re-judge; judges must ask of every new test "would it fail if the logic broke?"
- [x] 7.3 `/code-review high` over the diff (it touches `packages/`); fix verified findings
- [x] 7.4 Final run: `pnpm --dir packages/cli test`, `pnpm test:packager`, `pnpm hr:lint-barrels`, and the mirror drift check (`node scripts/packager/publish.mjs` leaves `git status --porcelain packages/cli/src/templates` empty); tick every T-250 acceptance criterion with its evidence before opening the PR to `main`
