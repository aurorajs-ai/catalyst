## Why

The Aurora YAML cannot declare a help text for a field, so a form with technical fields explains
nothing. In T-156 the twenty tooltips of the `sap-integration/sap-pull-source` form were written by
hand inside a generated file, and every regeneration of that module forces a manual reconciliation
of them. Backlog task: **T-250**.

## What Changes

- New optional key `widget.hint` on any aggregate property: `{ text: string, example?: string }`,
  inside the existing `widget` block (beside `span`, `tab`, `group`). The property-level
  `description` and `example` keep their current meaning and never produce a tooltip.
- Generated form: a field that declares `widget.hint` renders, next to its label, a focusable info
  icon (`lucideInfo`) with a Spartan tooltip (`hlmTooltip`) holding the translated hint and, when
  `example` is declared, a translated "Example: …" line. The markup is the T-156 pattern: the label
  and the icon are siblings inside a flex row. It applies to every field partial that includes
  `field-label.eta` (scalar fields and relationship selects) and to `boolean-field.eta`.
- The tooltip imports (`HlmTooltipImports`, `NgIcon`, `provideIcons`, `lucideInfo`) and the
  `provideIcons({ lucideInfo })` provider are emitted in the standalone and the embedded form only
  when at least one rendered field declares a hint.
- i18n: `generateFrontTranslations` seeds `<Field>Hint`, `<Field>Example` and one module-level
  `Example` key, add-if-missing, in `frontend/public/i18n/<bc>/{en,es}.json`. The YAML text is the
  seed; after the first run the JSON owns the translation.
- A field without `widget.hint` generates byte-identically to today.
- Migration: the twenty hand-written tooltips of `sap-pull-source` are declared in
  `blueprint/sap-integration/sap-pull-source.aurora.yaml`, the module is regenerated, and its form
  becomes pure generator output. The shared keys `WatermarkHint` and `CreationWatermarkHint` are
  replaced by per-field keys.
- Documentation: `widget.hint` in the `catalyst-schema` skill (`front-presentation.md`,
  `types-reference.md`), with its scaffold mirror regenerated.
- Outside the monorepo: `hint` added to `widgetDefinition` in
  `aurora-json-schema/aurora-2.0.json` (separate repository, own branch and PR), with positive and
  negative fixtures.

Architectural Artifact Gate: `widget.hint` changes the generation contract. The owner consented to
exactly this shape in session (T-250, 2026-10-20).

Out of scope: `grid-select-multiple-elements` (it renders no form label), list and detail views,
runtime validation of the YAML inside the CLI, languages other than `en` and `es`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frontend-module-generator`: the `widget` grammar gains `hint`; new requirements for the hint
  trigger markup, the gated tooltip imports and the seeding of the hint translation keys; the
  boolean-field label is no longer frozen by the required-marker requirement.

## Business rules affected

- `BR-SAP-PULL-SOURCE-001` — mantiene. The watermark hints only explain the marker in the form; the
  rule on when a watermark advances is untouched.
- `BR-SAP-PULL-SOURCE-002` — mantiene. The overlap hint describes the re-read window; the delta
  filter does not change.
- `BR-SAP-PULL-SOURCE-003` — mantiene. No extraction or locking code is touched; only the YAML
  presentation keys of the module change.

## Harness rules applicable

- `HR-CODEGEN-001` COMPLY — the regenerated `sap-pull-source` form is reconciled through its
  `.origin` file, hunk by hunk; no parallel hand-written module is created.
- `HR-BARRELS-005` COMPLY — the generated form imports Spartan, ng-icons and `@aurora` through their
  public entry points; no deep path is added.
- `HR-BARRELS-002` COMPLY — no `@bridges` barrel is touched.
- `HR-ARTIFACTS-001` COMPLY — the scaffold mirror under `packages/cli/src/templates/monorepo/` is a
  tracked artifact with a CI drift gate; it is regenerated with `node scripts/packager/publish.mjs`,
  never hand-edited.

## Impact

- `packages/cli/src/generator/domain/model.ts` (`PropertyWidget.hint`).
- `packages/cli/src/generator/engine/code-writer/code-writer.ts` (`generateFrontTranslations`).
- `packages/cli/src/templates/codegen/partials/form/field-label.eta`,
  `partials/fields/boolean-field.eta`, and the form component templates
  `frontend/module/__module_name__/features/{__module_name__-form,__module_name__-form-embed}.component.ts.eta`.
- `packages/cli/test/**` (new render and translation tests; existing goldens and baselines stay
  unchanged).
- `blueprint/sap-integration/sap-pull-source.aurora.yaml`, the regenerated
  `frontend/src/app/domains/admin/apps/sap-integration/sap-pull-source/features/sap-pull-source-form.component.ts`
  and `frontend/public/i18n/sap-integration/{en,es}.json`.
- `.claude/skills/catalyst-schema/{front-presentation,types-reference}.md` and their mirror under
  `packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema/`.
- `/Users/carlos/Projects/aurora/aurora-json-schema/aurora-2.0.json` and its fixtures (external
  repository).
- No backend, database or GraphQL contract change.
