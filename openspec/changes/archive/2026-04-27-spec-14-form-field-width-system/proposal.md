## Why

The current form field width system in `form-body.eta` is over-designed and
mixes concerns: three abrupt grid tiers (`compact`/`medium`/`full`) keyed by
field count, span keywords (`twoThirds`) whose meaning shifts per tier (1/2 in
compact, 2/3 elsewhere), `maxLength` reused as a UI proportion proxy, and zero
escape hatch for the designer (everything hardcoded in a `switch`). The result
is that a form with a single varchar(64) field renders at 50% width inside a
dialog (the bug that triggered this SPEC), gaps appear in mid-rows when fields
don't sum to a clean grid total, and the layout jumps from 2 columns to 6
when adding the sixth field. The cognitive load of reasoning about a single
`col-span` value (`pickGridMode` → `lengthToProportion` → `SPAN_TABLE` lookup
→ per-type exceptions) is disproportionate to the result. A uniform 12-column
grid plus a YAML-level `widget.span` override solves all of these at once.

## What Changes

- **BREAKING (template-internal, not runtime)**: every regenerated module
  with form fields produces different markup. Only two modules in the canary
  project use the form-body today, so no migration documentation is needed.
- **Uniform 12-column grid**. Every form, group, and tab uses
  `grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5`. The
  `compact`/`medium`/`full` tiers are removed entirely.
- **`widget.span` (integer 1–12)** added to the YAML schema as an optional
  per-property override. When declared, it is used verbatim. When absent, a
  default is chosen by type (and by `maxLength` for varchar only).
- **Default span table by type**:
  - `boolean` / `date` / `time` / `enum` (≤5 options): 3
  - `enum` (>5 options) / `int` / `smallint` / `bigint` / `decimal` / `float`
    / `id` with select widget: 4
  - `varchar` (no `maxLength` or > 80) / `text` / grid relations: 12
  - `varchar` (`maxLength` ≤ 30): 4
  - `varchar` (`maxLength` 31–80): 6
  - `password`: 6
  - `async-search-select`: 6
- **Auto-expand last field of an incomplete row**. A single-pass algorithm
  per container (form, group, tab): track row accumulator, wrap to next row
  when next field would overflow, expand the last field to fill the
  remaining row when its accumulated row leaves a gap. Preserves the
  existing `containerSize === 1` fix (single field always spans 12).
- **`maxLength` is decoupled from UI**. It now only influences the default
  span for `varchar` (as a proxy of typical value length). All other types
  derive span from the type alone. The hard-coded per-type rules in
  `calculateFieldColSpan` are gone.
- **Removed from the template**: `SPAN_TABLE`, `pickGridMode`,
  `lengthToProportion`, `gridClasses`, the per-tier wrapper class
  selection. Replaced with a single `getDefaultSpan(property)` and a
  `resolveFieldSpan(property)` helper.
- **Per-tab grid stays consistent**. SPEC-12 emitted a separate grid wrapper
  per `<hlm-tabs-content>`. That wrapper now uses the same 12-column class,
  with auto-expand evaluated per tab independently.
- **Dialog mode**: no special capping on the template side. The 12-column
  grid is identical, and the modal's CSS `max-width` (already applied in
  `dialog-frame.eta`) controls the rendered width.

## Capabilities

### New Capabilities
<!-- None — frontend-module-generator already covers the form rendering surface. -->

### Modified Capabilities

- `frontend-module-generator`: replaces the multi-tier grid + length-driven
  `col-span` logic with a uniform 12-column grid, a YAML-level
  `widget.span` override, a type-based default table, and an auto-expand
  pass for incomplete rows. Existing requirements about
  `form-body.eta`, the `*-form.component.ts` contract, and the tab/group
  interactions get extended scenarios; the SPAN_TABLE / tier-related
  scenarios are dropped.

## Impact

- **Templates affected**:
  - `src/templates/codegen/partials/form/form-body.eta` — grid wrapper,
    span resolution, auto-expand, removal of SPAN_TABLE et al.
- **Generator code**:
  - new helper `src/generator/domain/property-width.ts` (or extension of
    `property-pick-model.ts`) exposing `getDefaultSpan` and
    `resolveFieldSpan`.
  - `src/generator/domain/model.ts` — extend `PropertyWidget` interface
    with optional `span?: number`.
- **JSON schema**: `aurora-1.x.json` (in the `aurora-json-schema` repo)
  needs to recognize `widget.span` as integer 1–12. Without the schema
  update, YAMLs declaring `span` will pass linting but won't be
  type-checked.
- **YAMLs in `aurora-catalyst/blueprint/`**: no required changes. Existing
  YAMLs without `span` continue to work — the new defaults supersede the
  old layout calculation, so visual output changes by design.
- **Tests**: new fixtures for `getDefaultSpan` (one per type) and for the
  auto-expand algorithm (single field, two short fields, mixed types).
- **Aurora runtime**: zero impact. Pure Tailwind class change.
- **Downstream**: SPEC-12 (tabs) and SPEC-08/09/10 (form extraction,
  relational dispatch, grid-elements-manager) are unaffected — they
  delegate width to `form-body.eta`.
