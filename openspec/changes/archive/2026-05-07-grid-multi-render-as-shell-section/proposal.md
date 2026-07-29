## Why

Sub-change C (`grid-multi-manager-pattern-emission`, archived 2026-05-07) emitted the `grid-select-multiple-elements` widget INSIDE the form-body, with a 10-port I/O contract on the form (6 inputs + 4 outputs) and shell-level orchestrator wiring via passthrough. Visual inspection of `iam/role/edit/<id>` shows the manager widget cramped into the form card's `max-w-3xl` constraint — uncomfortable for a paginated table with search, filters, and 489 rows.

The sister manager widget `grid-elements-manager` (SPEC-15) renders OUTSIDE the form in the detail shell as its own `<section hlmCard>`, full container width. Comparing `iam/bounded-context/edit/<id>` (grid-elements-manager) vs `iam/role/edit/<id>` (grid-select-multiple-elements) makes the UX asymmetry obvious — same management intent, different layout.

Root cause: I (the implementer) over-interpreted an earlier user correction during sub-C exploration. The user said "widget renders where the YAML declares it" — meaning the widget MUST exist in the schema for any UI to render, NOT that the rendering location was fixed to inside the form. Aurora's grid-elements-manager precedent had already established that manager-style widgets render in the detail shell as separate sections. Sub-C should have applied the same pattern.

This change rewrites the emission to align grid-select-multiple-elements with the SPEC-15 pattern: render in the detail shell as a `<section hlmCard>` outside the form, full width. The form returns to a simple dumb leaf without the 10-port manager passthrough.

## What Changes

- **BREAKING (codegen output)**: `partials/form/form-body.eta::isRenderableField` extends its existing skip filter to also skip `widget.type === 'grid-select-multiple-elements'` in `view` mode (currently skipped only in `dialog` mode). The widget no longer renders inside the form-body in any mode.
- **BREAKING (codegen output)**: the detail shell template emits a `<section hlmCard>` per grid-multi widget on the aggregate, gated by `@if (mode() === 'edit')`. The section contains a header, content, and `<au-grid-select-multiple-elements>` directly bound to the shell's orchestrator (`<rel>Pivot.linked / candidates / membership`). The pattern mirrors the existing grid-elements-manager emission in the same template.
- **BREAKING (codegen output)**: form template removes the 10-port I/O contract for grid-multi widgets. The 6 input signals (`<rel>LinkedData`, `<rel>LinkedColumns`, `<rel>CandidatesData`, `<rel>CandidatesColumns`, `<rel>LinkedIds`, `<rel>Loading`) and 4 output signals (`<rel>LinkedStateChange`, `<rel>CandidatesStateChange`, `<rel>LinkRequested`, `<rel>UnlinkRequested`) are no longer emitted. The form is once again a dumb leaf.
- **BREAKING (codegen output)**: form template no longer imports `GridSelectMultipleElementsComponent`, `DataTableData`, `ManagerLoadingState`, `ServerTableState` for grid-multi widgets. `hasGridSelectMultipleField` returns to controlling only the `getRelationIncludes` import context (or evaporates entirely — verify during apply).
- **BREAKING (codegen output)**: view-frame.eta and view-frame-tabbed.eta partials drop the `<rel>LinkedData` / `<rel>LinkRequested` / etc. bindings on the `<au-<mod>-form>` tag (they were passing through to the form which no longer accepts them).
- **BREAKING (codegen output)**: `partials/relationships/grid-select-multiple-elements.eta` is reduced to a stub HTML comment (the partial is no longer dispatched — the form-body filter skips the widget). Kept as defensive no-op for any direct caller; otherwise effectively orphan.
- The detail shell continues to instantiate the manager bundle (`<rel>Membership` + `<rel>LinkedTable` + `<rel>CandidatesTable` + `<rel>Pivot` orchestrator). The `init()` call in the constructor stays. The `relationIncludes` and sequential init fixes from `fix-grid-multi-init-race-and-fk-includes` (archived 2026-05-07) stay too.
- Aggregates without grid-multi widgets regenerate byte-equivalent.

## Capabilities

### New Capabilities

<!-- None — fixes existing emission. -->

### Modified Capabilities

- `frontend-module-generator`: aligns `grid-select-multiple-elements` rendering with the existing `grid-elements-manager` pattern. The widget renders in the detail shell, not in the form-body.

## Impact

- **Files modified**:
  - `src/templates/codegen/partials/form/form-body.eta` — extend the filter to skip grid-multi in view mode too (currently skips only in dialog mode).
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta` — emit `<section hlmCard>` per grid-multi widget mirroring the existing grid-elements-manager pattern; bind to orchestrator's `<rel>Pivot` bundle.
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` — remove grid-multi I/O port emission, manager-pattern type imports.
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta` — same removal.
  - `src/templates/codegen/partials/form/view-frame.eta` — drop grid-multi bindings on the `<au-<mod>-form>` tag.
  - `src/templates/codegen/partials/form/view-frame-tabbed.eta` — same.
  - `src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta` — reduce to stub comment.
- **Verification**: `iam/role/edit/<id>` shows the permissions manager in its own full-width `<section hlmCard>` below the form card, matching the visual layout of `iam/bounded-context/edit/<id>` (grid-elements-manager). Console clean, tsc clean, byte-equivalence for non-grid-multi modules preserved.
- **Out of scope**: dialog-mode grid-multi remains a console.warn + skip (handled by `front.handler.ts` since `grid-multi-manager-pattern-emission`). Pivot data-access kept as-is from sub-change B.
