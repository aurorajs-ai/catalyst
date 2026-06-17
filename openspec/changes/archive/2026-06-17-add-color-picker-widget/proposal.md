## Why

The `@aurora/components/color-picker` component (`au-color-picker`, Signal Forms-native) already exists and is production-ready, but there is no way to reach it from the schema: a field cannot declare itself as a color input, so any module that wants a color picker (e.g. the `color` field of `cliter/hub/app.aurora.yaml`, used to tint each app card in the HUB launchpad) is forced to hand-edit the generated form. That breaks the schema-first contract. We need the generator to emit `<au-color-picker>` when a field declares `widget: type: color-picker`, exactly as it already does for `date-picker`/`datetime-picker`.

## What Changes

- Introduce a new **scalar** widget type `color-picker` in the Aurora widget vocabulary. It is the first widget routed by `widget.type` on a plain `varchar` field (existing scalar widgets — date/dateTime — are routed by `property.type`; the relationship widgets are routed by `widget.type`). No new dispatch mechanism: it reuses the `dispatchField()` switch already present in the form template.
- `aurora-json-schema`: add `"color-picker"` to the closed `widgetDefinition.type` enum in `aurora-1.4.json` (latest published version) so YAML validation accepts it.
- `aurora-catalyst-cli`: add `COLOR_PICKER: 'color-picker'` to the `WidgetType` const (single source of truth in the generator); add a new template partial `color-picker-field.eta` (mirroring `date-field.eta`); add a branch in `dispatchField()` of `form-body.eta`; wire `ColorPickerImports` into the form component template (`auroraImports` + `componentImports`) gated by a `hasColorPickerField` predicate.
- `aurora-catalyst` (consumer): set `widget: type: color-picker` on the `color` field of `cliter/hub/app.aurora.yaml`, regenerate the `hub/app` front module, and reconcile any `.origin`.
- No **BREAKING** changes: the enum and `WidgetType` const are additive; existing widgets and fields are untouched.

## Capabilities

### New Capabilities
- `color-picker-widget`: a field may declare `widget: type: color-picker` on a scalar (`varchar`) property, and the front-module generator emits a `<au-color-picker>` bound to the Signal Form via `[formField]`, importing `ColorPickerImports` from `@aurora`.

### Modified Capabilities
<!-- None: no existing capability's requirements change. The dispatch switch and import-wiring are extended additively, not respecified. -->

## Business rules affected

- `BR-HUB-APP-ACCOUNT-001` — **mantiene**: the `hub/app` front regen lands under `frontend/src/app/domains/admin/bounded-contexts/hub/app/**`, which overlaps this rule's paths, but the change only re-emits the create/edit form; the favorites pivot invariant is untouched.
- `BR-HUB-APP-ACCOUNT-002` — **mantiene**: same overlap, same rationale (reorder/preferences pivot behavior unchanged).
- `BR-HUB-APP-003` — **mantiene**: the `secret` single-exposure invariant is in the create mutation/credential bundle, not in the form widget; referenced only to record it was reviewed and is untouched.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**: the consumer change regenerates the module via `catalyst generate front module` and reconciles the produced `.origin` files; no shadow module, no hand-edit of generated code to dodge regen.
- `HR-BARRELS-001` (informational) — **COMPLY**: the generated form imports `ColorPickerImports` from the public `@aurora` barrel, not a deep file path.
- `HR-MODES-001` (informational) — **COMPLY**: work is done in Framework mode (extending the generator); this is not a Solution-mode YAGNI scenario.

(The `aurora-catalyst-cli` and `aurora-json-schema` edits live in separate repositories not covered by the harness `byPath` globs, which are scoped to the `aurora-catalyst` monorepo.)

## Impact

- **`aurora-json-schema`**: `aurora-1.4.json` — one enum entry. Editor (yaml-language-server) autocomplete + validation gain `color-picker`.
- **`aurora-catalyst-cli`**: `src/generator/domain/widget-type.ts` (const), `src/templates/codegen/partials/fields/color-picker-field.eta` (new), `src/templates/codegen/partials/form/form-body.eta` (dispatch branch), `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` (import wiring). Affects every future front-module regen that uses the widget. Existing modules unaffected unless their YAML opts in.
- **`aurora-catalyst`**: `cliter/hub/app.aurora.yaml` (widget declaration) + regenerated `hub/app` front form. The `au-color-picker` component itself already exists at `frontend/src/@aurora/components/color-picker` — no component change.
- **Tests**: TDD on the CLI change (the dispatch + import-wiring behavior). The `color` field is `varchar maxLength 8 nullable`, matching the component's `model<string | null>`.
