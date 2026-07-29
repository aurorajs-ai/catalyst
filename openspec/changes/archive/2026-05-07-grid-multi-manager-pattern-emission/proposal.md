## Why

`iam/role.aurora.yaml` declares `permissions` as a many-to-many with `widget.type: grid-select-multiple-elements`, but the codegen currently emits a stub for that widget — the form has NO UI to manage role↔permission membership. The runtime `<au-grid-select-multiple-elements>` is the SPEC-10 manager pattern (`linkedData / candidatesData / linkRequested / unlinkRequested` orchestrated by `useRelationshipPivot<TLinked, TCandidate, TPivot>`). The widget was deferred during `fix-codegen-template-emission-bugs` because the codegen had no way to emit the orchestrator + signal-based form bindings.

Sub-change A (`add-front-display-field`) and sub-change B (`skip-pivot-frontend-emission`) cleared the path: pivots are now correctly handled (no list/detail/form for them; data-access kept). Sub-change **C** (this change) closes the loop: the codegen emits `<au-grid-select-multiple-elements>` inside the form's body (where the YAML declares it), with the form receiving 6 inputs + emitting 4 outputs per widget; the detail shell instantiates `useRelationshipPivot` per grid-multi widget and binds form events to the orchestrator's methods. The widget is gated by `@if (mode() === 'edit')` because membership operations require a `parentId` that does not exist in `mode === 'new'`.

After this change ships, `iam/role` regenerates with a fully functional permissions manager (link/unlink permissions to a role with instant API calls). The grid-multi widget becomes the third dispatch path of `form-body.eta`, alongside the simple m2m widgets (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`) which keep their `string[]` FormControl model.

## What Changes

- **BREAKING (codegen output)**: `partials/relationships/grid-select-multiple-elements.eta` is rewritten from a stub HTML comment into the manager-pattern element. Emits `<au-grid-select-multiple-elements>` with the 6 input bindings + 4 output re-emissions, gated by `@if (mode() === 'edit')`.
- **BREAKING (codegen output)**: `partials/form/form-body.eta::isRenderableField` un-filters `GRID_SELECT_MULTIPLE_ELEMENTS` (added to the filter in `fix-codegen-template-emission-bugs` as a deferral). The widget renders again.
- **BREAKING (codegen output)**: `__module_name__-form.component.ts.eta` emits 6 new input signals + 4 new output signals per `widget.type: grid-select-multiple-elements` property on the aggregate. Inputs: `<rel>LinkedData`, `<rel>LinkedColumns`, `<rel>CandidatesData`, `<rel>CandidatesColumns`, `<rel>LinkedIds`, `<rel>Loading`. Outputs: `<rel>LinkedStateChange`, `<rel>CandidatesStateChange`, `<rel>LinkRequested`, `<rel>UnlinkRequested`. The naming convention prefixes the relSingular name (e.g., `permissionLinkedData` for the `permissions` m2m).
- **BREAKING (codegen output)**: `__module_name__-form.component.ts.eta` un-hardcodes `hasGridSelectMultipleField` (was forced to `false` in `fix-codegen-template-emission-bugs`). The flag returns to its honest derivation; `GridSelectMultipleElementsComponent` is imported when the aggregate has a grid-multi widget.
- **BREAKING (codegen output)**: `__module_name__-form.component.ts.eta` excludes grid-multi properties from `signalForm: FormGroup = this.fb.group({...})`. Membership lives in the pivot table, mutated by instant API calls — NOT in the form's submit payload.
- **BREAKING (codegen output)**: `__module_name__-detail.component.ts.eta` declares one `useRelationshipPivot<TLinked, TCandidate, TPivot>` instance per grid-multi widget on the aggregate. The shell template binds the form tag's manager inputs to the orchestrator's signals and wires the form's event outputs to `<orchestrator>.link / unlink / linked.setState / candidates.setState`.
- **BREAKING (codegen output)**: `__module_name__-form-embed.component.ts.eta` follows the same I/O contract as the regular form. Embed-mode widgets work the same way — the parent shell that hosts the form-embed instantiates the orchestrator.
- The grid-multi widget is INVALID in dialog-mode parents (the manager UI does not fit inside an `<hlm-dialog>` and `mode === 'new'` would have no `parentId`). When a YAML declares grid-multi on an aggregate with `front.detailMode: 'dialog'`, the codegen prints a warning and the widget is silently skipped (consistent with the existing `grid-elements-manager` warning for dialog mode).

## Capabilities

### New Capabilities

<!-- None — extends existing capability. -->

### Modified Capabilities

- `frontend-module-generator`: re-enables the `grid-select-multiple-elements` widget with the manager-pattern emission. Replaces the stub from `fix-codegen-template-emission-bugs` and the deferred requirement from that change.

## Impact

- **Files modified in `aurora-catalyst-cli`**:
  - `src/templates/codegen/partials/form/form-body.eta` — un-filter `GRID_SELECT_MULTIPLE_ELEMENTS` from `isRenderableField`.
  - `src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta` — rewrite from stub to manager-pattern element.
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` — emit per-widget input/output signals; un-hardcode `hasGridSelectMultipleField`; exclude grid-multi properties from the FormGroup; restore `GridSelectMultipleElementsComponent` import + componentImports.
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta` — same updates as form.
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta` — instantiate `useRelationshipPivot` per grid-multi widget; bind form template tag to orchestrator.
  - `src/generator/handlers/front.handler.ts` — warn when grid-multi is declared on a dialog-mode aggregate (analogous to existing tabs-in-dialog and grid-elements-manager-in-dialog warnings).
- **Files modified in `aurora-catalyst/frontend`** (downstream regen):
  - `iam/role/features/role-form.component.ts` — emits `permissionLinkedData / permissionLinkedColumns / ...` inputs + `permissionLinkRequested / ...` outputs. Gains `<au-grid-select-multiple-elements>` element gated by edit mode.
  - `iam/role/features/role-detail.component.ts` — instantiates `useRelationshipPivot<IamPermission, IamPermission, IamPermissionRole>` for the `permissions` m2m. Same for `accounts` if its widget is grid-multi.
- **Out of scope**:
  - Per-relation cross-schema lookup helpers for the orchestrator's config (target's list-config, columns factory, pivot's graphql operations). Some plumbing exists in `cross-schema-resolver.ts` (SPEC-15 / SPEC-17); extend as needed during apply.
  - The `<rel>Manager` bundle pattern (single input/output port aggregating all 10 ports). Defer to a follow-up if the explicit ports prove unwieldy in practice.
  - Resolvers pre-loading `<rel>LinkedData` / `<rel>CandidatesData`. The orchestrator handles the initial load via `useRelationshipPivot.init()`; no resolver changes needed.
- **Known constraint**: the widget is gated to `mode === 'edit'`. Users creating a new role cannot assign permissions until they save the role and navigate to its edit view. This is an explicit UX trade-off documented in the umbrella's design (Decision 4 of `pivot-and-displayfield-emission-strategy`).
