## 1. Form-body filter — unconditional skip

- [x] 1.1 Update `src/templates/codegen/partials/form/form-body.eta::isRenderableField` to skip `widget.type === GRID_SELECT_MULTIPLE_ELEMENTS` in ALL modes (currently only in dialog mode). Drop the `it.schema.front?.detailMode === 'dialog'` conjunction.

## 2. Detail shell — emit `<section hlmCard>` per grid-multi widget

- [x] 2.1 In `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`, after the `view-frame.eta` / `view-frame-tabbed.eta` include block, add an emission loop over `gridMultiMeta` that emits one `@if (mode() === 'edit') { <section hlmCard class="mt-4"> ... </section> }` block per widget.
- [x] 2.2 Inside the section, emit `<div hlmCardHeader>` with `<h3 hlmCardTitle>{{ t('<bcKebab>.<modKebab>.<RelPascal>') }}</h3>` and `<div hlmCardContent>` containing the `<au-grid-select-multiple-elements>` element.
- [x] 2.3 Bind the widget's inputs/outputs DIRECTLY to the orchestrator bundle (`<rel>Pivot.linked.data()`, `<rel>Pivot.candidates.data()`, `<rel>Pivot.membership.linkedIds()`, etc.) — NOT through the form's I/O ports.
- [x] 2.4 Verify the orchestrator bundle declarations (`<rel>Membership`, `<rel>LinkedTable`, `<rel>CandidatesTable`, `<rel>Pivot`) and `init()` sequencing remain unchanged.

## 3. Form template — strip 10-port grid-multi I/O

- [x] 3.1 In `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`, remove the per-widget I/O emission for grid-multi: 6 inputs (`<rel>LinkedData`, `<rel>LinkedColumns`, `<rel>CandidatesData`, `<rel>CandidatesColumns`, `<rel>LinkedIds`, `<rel>Loading`) and 4 outputs (`<rel>LinkedStateChange`, `<rel>CandidatesStateChange`, `<rel>LinkRequested`, `<rel>UnlinkRequested`).
- [x] 3.2 Remove conditional imports for `GridSelectMultipleElementsComponent`, `DataTableData`, `ManagerLoadingState`, `ServerTableState` from the form template.
- [x] 3.3 Repurpose or remove the `hasGridSelectMultipleField` flag in form.eta if it loses its purpose. Verify the form still has clean conditional imports.
- [x] 3.4 Repeat steps 3.1–3.3 for `__module_name__-form-embed.component.ts.eta`.

## 4. View-frame partials — drop grid-multi bindings on form tag

- [x] 4.1 In `src/templates/codegen/partials/form/view-frame.eta`, remove the `if (ccGridMultiByRel.has(meta.relSingular))` branch from the per-relation binding loop on the `<au-<mod>-form>` tag (the 8 bindings: 6 inputs + 2 events).
- [x] 4.2 In `src/templates/codegen/partials/form/view-frame-tabbed.eta`, repeat the same removal (the same 8 bindings).
- [x] 4.3 Verify the remaining branches (sync m2m, async, default) still emit correctly for non-grid-multi widgets.

## 5. Relationships partial — reduce to stub

- [x] 5.1 Replace the body of `src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta` with a header comment explaining why the partial is now a stub and a single HTML comment line referencing the property name.

## 6. Build and regenerate

- [x] 6.1 Run `pnpm build` from the CLI repo. Confirm clean exit.
- [x] 6.2 Regenerate `iam/role` (the canary grid-multi consumer). Verify no `[FILE OVERWRITE]` lines for files outside the expected diff.
- [x] 6.3 Regenerate non-grid-multi modules (tag, bounded-context, permission, tenant, user, account). Confirm byte-equivalence (no `[FILE OVERWRITE]` lines).
- [x] 6.4 Run `pnpm exec tsc --noEmit -p tsconfig.app.json` in the frontend. Confirm zero errors.

## 7. Browser verification

- [x] 7.1 Open `/iam/role/edit/<id>` in the running dev server. Confirm the form card shows simple fields only (name + permission FK select) constrained to its `max-w-3xl`.
- [x] 7.2 Confirm a separate `<section hlmCard class="mt-4">` renders BELOW the form card, full container width, containing the permissions manager widget.
- [x] 7.3 Confirm the linked table loads the assigned permissions (sequential init + relationIncludes survives — 489 permissions paginate correctly, FK columns like `boundedContext.name` resolve).
- [x] 7.4 Visual diff against `/iam/bounded-context/edit/<id>` (grid-elements-manager) — both pages should look identical in layout.

## 8. Archive memo

- [x] 8.1 Write `archive-memo.md` documenting: rationale for moving widget out of form (visual asymmetry observed in canary), the misinterpretation that led to sub-C's "Modelo X.1" decision, and the correct user intent ("widget exists in YAML = UI renders; location is unconstrained").
- [x] 8.2 Document forward guidance: future manager-style widgets render in detail shell as separate sections, mirroring SPEC-15 (`grid-elements-manager`). Form stays a dumb leaf.
- [x] 8.3 Run `openspec validate grid-multi-render-as-shell-section` to confirm well-formed.
