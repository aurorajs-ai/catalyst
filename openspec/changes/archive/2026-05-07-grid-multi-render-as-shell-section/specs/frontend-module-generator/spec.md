## ADDED Requirements

### Requirement: Detail shell emits `<section hlmCard>` per grid-multi widget

For each property with `widget.type: 'grid-select-multiple-elements'` on an aggregate with `front.detailMode: 'view'` (or unset), the detail shell template (`__module_name__-detail.component.ts.eta`) SHALL emit, AFTER the `view-frame.eta` / `view-frame-tabbed.eta` include, an `@if (mode() === 'edit')` block that wraps a `<section hlmCard>` containing:

- `<div hlmCardHeader>` with an `<h3 hlmCardTitle>` whose i18n key is `<bcKebab>.<modKebab>.<RelPascal>` (the relationship's singular name in PascalCase, e.g. `iam.role.Permissions`).
- `<div hlmCardContent>` containing the `<au-grid-select-multiple-elements>` element directly bound to the shell's orchestrator (`<rel>Pivot.linked.data()`, `<rel>Pivot.candidates.data()`, `<rel>Pivot.membership.linkedIds()`, etc.) — NOT through the form's I/O ports.

The section SHALL receive `class="mt-4"` to space it from the form card above. It SHALL NOT inherit the form card's `max-w-3xl` width constraint — the section uses the shell's container width.

The pattern mirrors the existing `grid-elements-manager` emission (SPEC-15) so the two manager widgets render identically as separate full-width cards below the form.

#### Scenario: Detail shell emits a separate section card for the manager widget

- **WHEN** the codegen processes `iam/role` (which has `permissions` declared with `widget.type: 'grid-select-multiple-elements'`) AND `front.detailMode` is `'view'` (the default)
- **THEN** the emitted `role-detail.component.ts` HTML body contains, AFTER the `view-frame.eta` include, an `@if (mode() === 'edit')` block
- **AND** the block contains a `<section hlmCard class="mt-4">` with header + content
- **AND** the section content has `<au-grid-select-multiple-elements>` with `[linkedData]="permissionPivot.linked.data()"` and the other 9 ports bound to `permissionPivot.*` directly
- **AND** the section is NOT inside the form's `<au-<mod>-form>` tag

#### Scenario: New mode hides the section

- **WHEN** a detail shell is rendered with `mode() === 'new'`
- **THEN** the rendered HTML does NOT contain the `<section hlmCard>` for the grid-multi widget (the `@if` evaluates false)
- **AND** the form card above renders normally with no manager widget either

#### Scenario: Aggregate without grid-multi widgets emits no section

- **WHEN** the codegen processes an aggregate with no property declaring `widget.type: 'grid-select-multiple-elements'`
- **THEN** the emitted detail shell does NOT contain the `<section hlmCard>` for any grid-multi widget
- **AND** the regen produces byte-equivalent output to a version where this requirement did not exist

### Requirement: Form-body filter unconditionally skips `grid-select-multiple-elements`

The `partials/form/form-body.eta::isRenderableField` filter SHALL skip any property with `widget.type: 'grid-select-multiple-elements'` regardless of `front.detailMode`. The widget is rendered by the detail shell in `view` mode and warned-and-skipped in `dialog` mode (per the dialog-mode warning requirement) — in neither case does the form-body emit the widget.

This makes the `partials/relationships/grid-select-multiple-elements.eta` partial unreachable from the dispatch path. The partial remains on disk as a defensive stub for any direct caller, but is never invoked by the form-body emission.

#### Scenario: Form-body skips grid-multi widget in view mode

- **WHEN** the form-body is rendered for an aggregate with `front.detailMode: 'view'` (or unset) AND a property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the form-body's `isRenderableField` returns `false` for that property
- **AND** no relational dispatch is performed for it
- **AND** the form-body's emitted HTML does NOT contain the grid-select-multiple-elements partial output

#### Scenario: Form-body skips grid-multi widget in dialog mode

- **WHEN** the form-body is rendered for an aggregate with `front.detailMode: 'dialog'` AND a property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the form-body's `isRenderableField` returns `false` for that property
- **AND** the dialog-mode warning fires per the existing `front.handler.ts` precedent (separate from the form-body filter)

## MODIFIED Requirements

### Requirement: `grid-select-multiple-elements.eta` partial

The codegen SHALL emit a working manager-pattern UI for `widget.type: 'grid-select-multiple-elements'`. The widget renders as a `<section hlmCard>` IN THE DETAIL SHELL, not inside the form-body, mirroring the established `grid-elements-manager` pattern (SPEC-15).

In `view`-mode aggregates the section MUST render with full functionality, gated by `@if (mode() === 'edit')`. In `dialog`-mode aggregates the codegen MUST print the warning and skip rendering (per the dialog-mode warning requirement).

The partial `partials/relationships/grid-select-multiple-elements.eta` SHALL be reduced to a stub HTML comment. The form-body filter unconditionally skips the widget, making the partial unreachable from the dispatch path. The partial is kept on disk as a defensive no-op for any direct caller.

#### Scenario: Partial is a stub HTML comment

- **WHEN** the partial `partials/relationships/grid-select-multiple-elements.eta` is invoked directly (defensive path; the form-body filter normally prevents this)
- **THEN** the rendered output is a single HTML comment line documenting that the widget is rendered by the detail shell, not by form-body
- **AND** does NOT contain `<au-grid-select-multiple-elements>` or any binding

#### Scenario: `grid-select-multiple-elements` widget renders in detail shell

- **WHEN** an aggregate declares `widget.type: 'grid-select-multiple-elements'` on a property with `front.detailMode: 'view'`
- **THEN** the codegen emits a working manager-pattern UI as a `<section hlmCard>` in the detail shell (per the ADDED requirement above)
- **AND** the form-body filter skips the widget unconditionally
- **AND** the form template does NOT emit the per-widget I/O contract (the 10 ports)

### Requirement: Detail shell instantiates `useRelationshipPivot` per grid-multi widget

The detail shell template (`__module_name__-detail.component.ts.eta`) SHALL declare one decomposed orchestrator bundle per property with `widget.type: 'grid-select-multiple-elements'` on the aggregate. Naming: `<rel>Pivot` (e.g., `permissionPivot`). The bundle is composed of:

- `<rel>Membership = usePivotMembership(...)` — tracks which target IDs are linked to the parent
- `<rel>LinkedTable = usePaginatedDataTable<<TLinked>>(...)` — paginates the linked rows
- `<rel>CandidatesTable = usePaginatedDataTable<<TCandidate>>(...)` — paginates the candidate picker
- `<rel>Pivot` — a hand-rolled bundle exposing `{ linked, candidates, membership, link, unlink }`

The shell template's HTML SHALL bind the `<au-grid-select-multiple-elements>` element's inputs/outputs DIRECTLY to the orchestrator bundle, INSIDE the `<section hlmCard>` emitted by the shell. The form's `<au-<mod>-form>` tag SHALL NOT receive any grid-multi-related bindings — the form is a dumb leaf without per-widget I/O ports.

The shell SHALL declare the `<rel>LinkedColumns` and `<rel>CandidatesColumns` as static `DataTableColumnDef[]` arrays from the target aggregate's column factory `get<Target>StandaloneColumns({ translator })`.

The `init()` sequencing requirement (await membership.refresh() then linkedTable.refetch()) and the `relationIncludes` requirement remain unchanged from the prior change.

#### Scenario: Detail shell instantiates orchestrator and binds widget directly

- **WHEN** the codegen emits the detail shell for `iam/role` (which has `permissions` grid-multi widget)
- **THEN** the shell declares the decomposed bundle (`permissionMembership`, `permissionLinkedTable`, `permissionCandidatesTable`, `permissionPivot`)
- **AND** the `<au-grid-select-multiple-elements>` element inside the `<section hlmCard>` binds `[linkedData]="permissionPivot.linked.data()"` and the other 9 ports directly to the orchestrator
- **AND** the events `(linkRequested)` / `(unlinkRequested)` are wired to `permissionPivot.link / unlink`
- **AND** the `<au-role-form>` tag does NOT receive any `permission*` bindings

#### Scenario: Form tag in view-frame partials drops grid-multi bindings

- **WHEN** `view-frame.eta` or `view-frame-tabbed.eta` emits the `<au-<mod>-form>` tag for an aggregate with grid-multi widgets
- **THEN** the tag's binding list contains the bindings for `select`, `multiple-select`, search-select variants, grid-select-element, and async-search-select widgets
- **AND** does NOT contain any `<rel>LinkedData`, `<rel>LinkedColumns`, `<rel>CandidatesData`, `<rel>CandidatesColumns`, `<rel>LinkedIds`, `<rel>Loading`, `<rel>LinkRequested`, `<rel>UnlinkRequested` for any grid-multi `<rel>`

### Requirement: Codegen warns and skips when grid-multi is declared on a dialog-mode aggregate

When an aggregate declares `front.detailMode: 'dialog'` AND has at least one property with `widget.type: 'grid-select-multiple-elements'`, the codegen SHALL print a warning at emission time and skip rendering the manager widget for that aggregate. The form-body's `isRenderableField` filter SHALL exclude `GRID_SELECT_MULTIPLE_ELEMENTS` UNCONDITIONALLY (in both `view` and `dialog` modes) — the widget renders only via the detail shell's `<section hlmCard>` emission, which is itself skipped for dialog-mode aggregates because dialog-mode does not emit a detail shell.

The warning format mirrors existing precedents (SPEC-12 tabs-in-dialog, SPEC-15 grid-elements-manager-in-dialog):

```
[grid-select-multiple-elements warning] Module <bc>/<mod> declares widget.type: 'grid-select-multiple-elements' but uses detailMode: 'dialog'. The manager widget renders as a separate <section hlmCard> in the detail shell, which is not emitted for dialog-mode aggregates. The widget is skipped at codegen time.
```

#### Scenario: Dialog-mode aggregate with grid-multi widget gets warning + skip

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'dialog'` AND a grid-multi widget
- **THEN** the codegen prints the `[grid-select-multiple-elements warning]` to stderr
- **AND** the emitted form does NOT include the widget element nor any per-widget I/O signals (the I/O contract is no longer emitted in any mode)
- **AND** the form's FormGroup excludes the property
- **AND** no detail shell is emitted (dialog-mode aggregates skip the detail file)

#### Scenario: View-mode aggregate with grid-multi widget renders in detail shell section

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'view'` (or unset, which defaults to `'view'`) AND a grid-multi widget
- **THEN** no warning is printed
- **AND** the form-body skips the widget (per the unconditional filter)
- **AND** the detail shell emits a `<section hlmCard>` with the widget bound to the orchestrator bundle (per the ADDED requirement above)

### Requirement: Form template extends conditional imports for relational types

The form component template's conditional imports SHALL recognize each
relational `widget.type` and import only the dependencies that are
actually used:

- `select` or `multiple-select` present → import `HlmSelectImports` from
  `@spartan-ng/helm/select` AND `BrnSelectImports` from `@spartan-ng/brain/select`.
- `async-search-select` present → import the
  `AsyncSelectSearchComponent` (or its public name) from `@aurora`.
- `grid-select-element` present → import `GridSelectElementComponent` from `@aurora`.

The form template SHALL NOT import `GridSelectMultipleElementsComponent`, `DataTableData`, `ManagerLoadingState`, or `ServerTableState` — these were used by the per-widget I/O contract that no longer exists. The widget renders in the detail shell, which owns these imports.

A module without any relational `widget.type` SHALL NOT import any of
these symbols (zero regression for non-relational modules; pivot tables stay
import-clean).

#### Scenario: select-only module imports only select primitives

- **WHEN** a module has one FK with `widget.type: 'select'` and no other relational types
- **THEN** the emitted form imports `HlmSelectImports` and `BrnSelectImports` but does NOT import the SPEC-06 components

#### Scenario: pivot module imports no relational dependencies

- **WHEN** a pivot aggregate has only `id` PKs and FKs without `widget`
- **THEN** the emitted form imports NO Spartan select primitives and NO SPEC-06 components

#### Scenario: grid-multi-only aggregate does not import the manager component

- **WHEN** an aggregate has a grid-multi widget but no other relational types that demand the manager component (i.e., the form only sees the m2m field but the widget renders elsewhere)
- **THEN** the emitted form does NOT import `GridSelectMultipleElementsComponent`, `DataTableData`, `ManagerLoadingState`, or `ServerTableState`
- **AND** the detail shell imports `GridSelectMultipleElementsComponent` and the type aliases instead

## REMOVED Requirements

### Requirement: Form emits per-widget I/O contract for `grid-select-multiple-elements`

**Reason**: The grid-select-multiple-elements widget no longer renders inside the form. It renders in the detail shell as a `<section hlmCard>` directly bound to the orchestrator bundle. The 10-port passthrough contract is therefore unnecessary — the form returns to a dumb leaf.

**Migration**: Hand-edited downstream forms that depended on `<rel>LinkedData` / `<rel>LinkedColumns` / `<rel>CandidatesData` / `<rel>CandidatesColumns` / `<rel>LinkedIds` / `<rel>Loading` inputs or `<rel>LinkedStateChange` / `<rel>CandidatesStateChange` / `<rel>LinkRequested` / `<rel>UnlinkRequested` outputs MUST be updated. Regenerate the form (it returns to the simple field-only contract) and rely on the detail shell's section to render the widget. No data-flow change is required at the orchestrator level — the bundle wiring is identical, only the rendering location moves.

### Requirement: Form template emits the manager widget element gated by `mode === 'edit'`

**Reason**: The widget no longer renders inside the form. The `@if (mode() === 'edit')` gate moved up to the detail shell's `<section hlmCard>` emission. The form-body filter now unconditionally skips the widget, so the form template's HTML body does not contain the element under any conditions.

**Migration**: No action needed for codegen consumers — the form-body simply omits the widget. Detail shell consumers see the widget in a separate full-width card below the form card.
