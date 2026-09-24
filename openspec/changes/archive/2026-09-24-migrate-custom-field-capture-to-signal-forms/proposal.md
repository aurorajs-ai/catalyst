## Why

Custom-field capture keeps a second, hand-written validation system (plain signals plus `isCustomFieldValueMissing`/`isOptionMember`), while every other form in the project uses Signal Forms. Validity is therefore split between the host's `signalForm` and the component's own `valid()`/`dirty()`, and every generated host combines the two by hand. That split already produced a real defect (T-163, judgment-day round 2, finding 6): while translating, the disabled custom-field fieldset stopped the user from fixing a required field, but the Save gate kept reading `customFieldsValid()`, so the user was locked out. The fix was one more branch in three Save-gate templates — a branch every new host can forget. With a single source of validity that defect cannot exist.

It has to happen now: the only consumers of the component are the three fixture forms in this repo, and the first real consumer (the IAG7 app, T-170) does not exist yet. A breaking change to the component contract is cheap today and expensive after T-170.

## What Changes

- **BREAKING** `au-custom-field-capture-form` becomes purely presentational. It receives the `FieldTree` of the host's `customFieldValues` record and the groups, binds every control with `[formField]`, and renders each field's `errors()`. It no longer has a `values` input, and no longer exposes `valid()`, `dirty()` or `submissionValues()`.
- The custom-field values become part of the HOST's Signal Forms model: `customFieldValues: Record<definitionId, CustomFieldCaptureValue>`. The host schema applies a per-entry schema with `applyEach`, so no definition id is enumerated when the form is built.
- The component's `lib/` gains three pure exports: the entry-schema factory (required and option-membership rules that read the definition through `ctx.key()` from a catalog signal), `buildCustomFieldSubmission` (the current `submissionValues()` semantics, unchanged), and the seed-merge function the host model uses when the catalog arrives late.
- The generated form and form-embed templates carry the new model, schema, seed merge and submission call. The public `customFieldsValid`, `customFieldsDirty` and `viewChild(CustomFieldCaptureForm)` disappear from generated hosts.
- The three Save-gate frames (`view-frame.eta`, `view-frame-tabbed.eta`, `dialog-frame.eta`) emit the SAME gate for a custom-field module as for any other form: `form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()`. The translation lock-out branch is removed. The translation mode disables the custom-field subtree with `disabled()` in the host schema instead.
- Known behavior change: Signal Forms `dirty()` is sticky. Editing a custom field and then reverting it keeps Save enabled, as the static fields already do.
- The component JSDoc replaces its incorrect "why plain signals" paragraph with the real reason (NG8118) and describes the new presentational contract.
- The three fixture forms (and the shells that host them) are regenerated, and the packager mirror of the component is regenerated.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `custom-field-value-frontend`: the capture requirement now states one validity and dirty source (the host's Signal Form) and the uniform Save gate. The JSDoc requirement is replaced by the new presentational contract and the real NG8118 reason. New requirements cover submission-set equivalence, late and vanishing catalog keys, and the translation mode.

## Business rules affected

- `BR-TOOLS-CUSTOM-FIELD-006` — **mantiene**. The backend still decides required fields against the resulting state. This change keeps the exact submission set the frontend sends today, including a required field sent when present and `null` for a cleared value.
- `BR-TOOLS-CUSTOM-FIELD-005` — **mantiene**. Option membership is still checked by option id on the client, as a UX convenience.

## Harness rules applicable

- `HR-PORTS-001` — COMPLY. The new `lib/` functions live in `@aurora/components/custom-field-capture-form/` and import nothing from `@app` or the `tools` domain; the catalog still arrives through the existing `CustomFieldCatalogService` port.
- `HR-BARRELS-004` — COMPLY. The new `lib/` exports are re-exported from the component's existing `index.ts`, and generated hosts import them from `@aurora`.
- `HR-BARRELS-002` — COMPLY. No `@bridges` barrel is involved.
- `HR-CODEGEN-001` — COMPLY. The fixture files are regenerated with the CLI and any `.origin` pair is reconciled; the logic change lives in the `.eta` templates, not in hand edits of generated output.
- `HR-MODES-001` — COMPLY. Framework mode: the generator and the `@aurora` component are fixed once instead of patching each fixture.

## Impact

- `frontend/src/@aurora/components/custom-field-capture-form/**` — component, `lib/`, specs and `index.ts`.
- `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` and `__module_name__-form-embed.component.ts.eta`.
- `packages/cli/src/templates/codegen/partials/form/view-frame.eta`, `view-frame-tabbed.eta`, `dialog-frame.eta`.
- Generator tests: `packages/cli/test/codegen/frontend/custom-field-value-form.test.ts`, `custom-field-value-and-encrypted-form.test.ts`, and the ambient stubs in `packages/cli/test/helpers/typecheck-rendered-frontend.ts`.
- Regenerated: `frontend/src/app/domains/admin/apps/fixture/custom-field-parent/**` and `custom-field-child/**` (form, form-embed, detail and list shells).
- Regenerated mirror: `packages/cli/src/templates/frontend/application/src/@aurora/components/custom-field-capture-form/**`.
- No backend, GraphQL or YAML change. The wire payload (`customFieldValues: {definitionId, value}[]`) is unchanged.
- Coordination: T-179 (ENCRYPTED custom-field type) touches the same component; whichever lands second rebases on the other.
