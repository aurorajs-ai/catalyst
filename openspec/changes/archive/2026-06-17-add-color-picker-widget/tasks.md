## 1. Schema vocabulary (aurora-json-schema)

- [x] 1.1 In `aurora-json-schema/aurora-1.4.json`, add `"color-picker"` to the `#/definitions/widgetDefinition/properties/type` enum (keep alphabetical order with the existing 9 values).
- [x] 1.2 Verify a fixture/property with `widget: { type: color-picker }` validates against `aurora-1.4.json`, and that an unknown widget value (`not-a-real-widget`) still fails validation (enum stays closed).

## 2. Generator widget token (aurora-catalyst-cli) — TDD

- [x] 2.1 Read `aurora-catalyst-cli/package.json` + existing generator/template tests to confirm the test runner (expected `pnpm --filter <pkg> test`) and the established test style; record the exact package name.
- [x] 2.2 (RED) Write a failing unit test asserting `WidgetType.COLOR_PICKER === 'color-picker'` and that it is exported/re-exported from `model.ts`. Run it; see it fail.
- [x] 2.3 (GREEN) Add `COLOR_PICKER: 'color-picker'` to the `WidgetType` const in `src/generator/domain/widget-type.ts`. Run the test; see it pass.

## 3. Form template emission (aurora-catalyst-cli) — TDD at the `.eta` template level

- [x] 3.1 (RED) Write a failing template/generator render test: a fixture module with a `varchar` property declaring `widget: { type: color-picker }` SHALL render a form whose HTML contains `<au-color-picker` with `inputId="<field>"` and `[formField]="signalForm.<field>"`, and whose `*-form.component.ts` imports `ColorPickerImports` from `@aurora` and lists it in `imports`. Run it; see it fail.
- [x] 3.2 (RED) Write a failing negative-path test: a fixture module with NO color-picker field SHALL render neither `ColorPickerImports` nor `<au-color-picker>`. Run it; see it fail (or assert it already passes as a guard once green).
- [x] 3.3 (GREEN) Create `src/templates/codegen/partials/fields/color-picker-field.eta`, mirroring `date-field.eta`: `<hlm-field>` wrapper, `field-label`/`field-errors` includes, `<au-color-picker inputId="<%= it.propCamel %>" [formField]="signalForm.<%= it.propCamel %>" />`.
- [x] 3.4 (GREEN) In `src/templates/codegen/partials/form/form-body.eta`, add a `dispatchField()` branch `if (widgetType === it.widgetType.COLOR_PICKER) return include('/partials/fields/color-picker-field', …)`, placed with the other `widget.type` branches and before the `property.type` fallback.
- [x] 3.5 (GREEN) In `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`, add `const hasColorPickerField = renderedFields.some(p => p.widget?.type === it.widgetType.COLOR_PICKER);` and, gated by it, push `'ColorPickerImports'` to both `auroraImports` and `componentImports` (mirror the `hasDateField` → `DatePicker` wiring).
- [x] 3.6 Run the section-3 tests; all pass (green). Refactor only if it keeps every test green.

## 4. Apply the widget in the consumer (aurora-catalyst)

- [x] 4.1 In `blueprint/hub/app.aurora.yaml`, add `widget: { type: color-picker }` to the `color` property (keep its `varchar`/`maxLength: 8`/`nullable: true` attributes).
- [x] 4.2 Make the locally-built `aurora-catalyst-cli` the one the consumer runs (prefer `link:` over a stale `dist`, per the project's core-back lesson) so the regen uses the new generator.
- [x] 4.3 Regenerate the front module: `catalyst generate front module --name=hub/app`.
- [x] 4.4 Reconcile any `.origin` produced (`catalyst origin list/diff`, then `accept`/`reject` per the `catalyst-cli` workflow — adopt template improvements, preserve genuine customizations). HR-CODEGEN-001 COMPLY.
- [x] 4.5 Verify the generated `hub/app` form renders `<au-color-picker [formField]="signalForm.color">` and imports `ColorPickerImports` from `@aurora`; confirm `pnpm --filter aurora-front build` is clean (trust the build, not the editor LSP).

## 5. Verification gate (FRESH context, NOT the implementer)

- [x] 5.1 Run `/code-review` over the full change diff across the three repos (Medium tier). The review MUST judge test quality — for each new CLI test, confirm it would FAIL if the widget logic were broken (no tautological tests). Fix every confirmed finding before archive. — DONE: fresh-context review proved tests are meaningful via adversarial breakage (dispatch/import/const each turn the right test RED). Findings resolved: `inputId="color"` was already present (review mis-stated); the lock-dedup "fix" was reverted as a net-negative (it set integrity to the on-disk hash, which per `file-writer.ts:95-102` would make the next regen OVERWRITE the hand-customized `app-form.component.ts` — integrity MUST be the template-output hash so the file stays `.origin`-protected). Lock restored to HEAD; form protected.
